import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function normalizeStops(rawList: unknown): Array<{ code: string; name: string; seq: number }> {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .map((item: Record<string, unknown>, idx: number) => {
      const nested =
        (item.station as Record<string, unknown> | undefined) ?? undefined;
      const code = String(
        item.stationCode ??
          item.station_code ??
          item.stnCode ??
          item.code ??
          nested?.code ??
          nested?.stationCode ??
          '',
      )
        .trim()
        .toUpperCase();
      const name = String(
        item.stationName ??
          item.station_name ??
          item.stnName ??
          item.name ??
          nested?.name ??
          nested?.stationName ??
          '',
      ).trim();
      const seq = Number(item.sequence ?? item.seq ?? item.stopNumber ?? idx + 1);
      return { code, name, seq };
    })
    .filter((s) => s.code || s.name);
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const trainNumber = String(body?.trainNumber ?? '').replace(/\D/g, '');

    if (trainNumber.length !== 5) {
      return jsonResponse({ ok: false, error: 'Invalid 5-digit train number' }, 400);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const supabase = createClient(supabaseUrl, serviceKey);

    // 1. Check Postgres cache first
    const { data: cached } = await supabase
      .from('train_routes')
      .select('train_number, train_name, stops')
      .eq('train_number', trainNumber)
      .maybeSingle();

    if (cached && Array.isArray(cached.stops) && cached.stops.length > 0) {
      return jsonResponse({
        ok: true,
        cached: true,
        trainNumber: cached.train_number,
        trainName: cached.train_name,
        stops: cached.stops,
      });
    }

    // 2. Fetch live 2026 schedule from RailRadar if API key is configured
    const railRadarKey = Deno.env.get('RAILRADAR_API_KEY') ?? '';
    if (!railRadarKey) {
      return jsonResponse({
        ok: false,
        needsApiKey: true,
        stops: [],
      });
    }

    const apiRes = await fetch(
      `https://api.railradar.in/v1/trains/${trainNumber}?haltsOnly=true`,
      {
        headers: {
          Authorization: `Bearer ${railRadarKey}`,
          'X-Api-Key': railRadarKey,
        },
      },
    );

    if (!apiRes.ok) {
      return jsonResponse({
        ok: false,
        error: `RailRadar API returned ${apiRes.status}`,
        stops: [],
      });
    }

    const payload = await apiRes.json();
    const data = payload?.data ?? payload ?? {};
    const trainObj = data?.train ?? data;
    const trainName = String(
      trainObj?.trainName ??
        trainObj?.train_name ??
        trainObj?.name ??
        data?.trainName ??
        data?.name ??
        `Train ${trainNumber}`,
    ).trim();

    let rawStops =
      data?.route ??
      data?.schedule ??
      data?.schedules ??
      data?.stations ??
      data?.halts ??
      data?.stops ??
      trainObj?.route ??
      trainObj?.schedule ??
      trainObj?.stops ??
      [];

    // Fallback to /route?stops=true if primary response didn't contain stop array
    if (!Array.isArray(rawStops) || rawStops.length === 0) {
      const routeRes = await fetch(
        `https://api.railradar.in/v1/trains/${trainNumber}/route?stops=true`,
        {
          headers: {
            Authorization: `Bearer ${railRadarKey}`,
            'X-Api-Key': railRadarKey,
          },
        },
      );
      if (routeRes.ok) {
        const routePayload = await routeRes.json();
        const rData = routePayload?.data ?? routePayload ?? {};
        rawStops =
          rData?.stops ??
          rData?.route ??
          rData?.stations ??
          routePayload?.stops ??
          [];
      }
    }

    const stops = normalizeStops(rawStops);

    if (stops.length === 0) {
      return jsonResponse({
        ok: false,
        error: 'No halts found for this train number',
        stops: [],
      });
    }

    const stopCodes = stops.map((s) => s.code).filter(Boolean);

    // 3. Cache permanently in public.train_routes
    await supabase.from('train_routes').upsert(
      {
        train_number: trainNumber,
        train_name: trainName,
        stops,
        stop_codes: stopCodes,
        source: 'railradar',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'train_number' },
    );

    return jsonResponse({
      ok: true,
      cached: false,
      trainNumber,
      trainName,
      stops,
    });
  } catch (err) {
    return jsonResponse(
      { ok: false, error: String(err), stops: [] },
      500,
    );
  }
});
