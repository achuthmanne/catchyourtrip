import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.49.1';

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

function normalizeFlightIata(raw: unknown): string {
  return String(raw ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .trim();
}

function extractTimeHhMm(value: unknown): string {
  const str = String(value ?? '').trim();
  if (!str) return '';
  const match = str.match(/\b(\d{2}:\d{2})\b/);
  return match ? match[1] : '';
}

function getTodayDateUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

async function fetchFromAeroDataBox(
  flightIata: string,
  journeyDate: string,
  apiKey: string,
) {
  const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(journeyDate)
    ? journeyDate
    : getTodayDateUtc();
  const res = await fetch(
    `https://aerodatabox.p.rapidapi.com/flights/number/${encodeURIComponent(
      flightIata,
    )}/${targetDate}`,
    {
      headers: {
        'X-RapidAPI-Key': apiKey,
        'X-RapidAPI-Host': 'aerodatabox.p.rapidapi.com',
      },
    },
  );
  if (!res.ok) return null;

  const list = await res.json().catch(() => null);
  const flight = Array.isArray(list) ? list[0] : list;
  if (!flight || typeof flight !== 'object') return null;

  const dep = (flight.departure ?? {}) as Record<string, unknown>;
  const arr = (flight.arrival ?? {}) as Record<string, unknown>;
  const depAirport = (dep.airport ?? {}) as Record<string, unknown>;
  const arrAirport = (arr.airport ?? {}) as Record<string, unknown>;
  const depSched = (dep.scheduledTime ?? {}) as Record<string, unknown>;
  const arrSched = (arr.scheduledTime ?? {}) as Record<string, unknown>;
  const airline = (flight.airline ?? {}) as Record<string, unknown>;

  const originCode = String(depAirport.iata ?? '').trim().toUpperCase();
  const destinationCode = String(arrAirport.iata ?? '').trim().toUpperCase();
  if (!originCode && !destinationCode) return null;

  return {
    flight_iata: flightIata,
    airline_name: String(airline.name ?? '').trim(),
    origin_code: originCode,
    origin_name: String(depAirport.municipalityName ?? depAirport.name ?? '').trim(),
    destination_code: destinationCode,
    destination_name: String(arrAirport.municipalityName ?? arrAirport.name ?? '').trim(),
    departure_time: extractTimeHhMm(depSched.local ?? dep.scheduledTimeLocal ?? ''),
    arrival_time: extractTimeHhMm(arrSched.local ?? arr.scheduledTimeLocal ?? ''),
  };
}

async function fetchFromAirLabs(flightIata: string, apiKey: string) {
  const routesRes = await fetch(
    `https://airlabs.co/api/v9/routes?flight_iata=${encodeURIComponent(
      flightIata,
    )}&api_key=${encodeURIComponent(apiKey)}`,
  );
  if (routesRes.ok) {
    const routesJson = await routesRes.json().catch(() => null);
    const first = Array.isArray(routesJson?.response)
      ? routesJson.response[0]
      : null;
    if (first && (first.dep_iata || first.arr_iata)) {
      return {
        flight_iata: flightIata,
        airline_name: '',
        origin_code: String(first.dep_iata ?? '').trim().toUpperCase(),
        origin_name: '',
        destination_code: String(first.arr_iata ?? '').trim().toUpperCase(),
        destination_name: '',
        departure_time: extractTimeHhMm(first.dep_time ?? ''),
        arrival_time: extractTimeHhMm(first.arr_time ?? ''),
      };
    }
  }

  const liveRes = await fetch(
    `https://airlabs.co/api/v9/flight?flight_iata=${encodeURIComponent(
      flightIata,
    )}&api_key=${encodeURIComponent(apiKey)}`,
  );
  if (!liveRes.ok) return null;
  const liveJson = await liveRes.json().catch(() => null);
  const info = liveJson?.response;
  if (!info || (!info.dep_iata && !info.arr_iata)) return null;

  return {
    flight_iata: flightIata,
    airline_name: String(info.airline_name ?? '').trim(),
    origin_code: String(info.dep_iata ?? '').trim().toUpperCase(),
    origin_name: String(info.dep_city ?? info.dep_name ?? '').trim(),
    destination_code: String(info.arr_iata ?? '').trim().toUpperCase(),
    destination_name: String(info.arr_city ?? info.arr_name ?? '').trim(),
    departure_time: extractTimeHhMm(info.dep_time ?? ''),
    arrival_time: extractTimeHhMm(info.arr_time ?? ''),
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const flightIata = normalizeFlightIata(body?.flightNumber);
    const journeyDate = String(body?.journeyDate ?? '').trim();

    if (!/^[A-Z0-9]{2}\d{1,4}[A-Z]?$/.test(flightIata)) {
      return jsonResponse({ ok: false, error: 'Invalid flight number' }, 400);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const supabase = createClient(supabaseUrl, serviceKey);

    const { data: cached } = await supabase
      .from('flight_routes')
      .select('*')
      .eq('flight_iata', flightIata)
      .maybeSingle();

    if (cached && (cached.origin_code || cached.destination_code)) {
      return jsonResponse({
        ok: true,
        cached: true,
        flight: cached,
      });
    }

    const aeroKey = Deno.env.get('AERODATABOX_RAPIDAPI_KEY') ?? '';
    const airLabsKey = Deno.env.get('AIRLABS_API_KEY') ?? '';

    if (!aeroKey && !airLabsKey) {
      return jsonResponse({
        ok: false,
        needsApiKey: true,
        flight: null,
      });
    }

    let resolved = null;
    if (aeroKey) {
      resolved = await fetchFromAeroDataBox(flightIata, journeyDate, aeroKey);
    }
    if (!resolved && airLabsKey) {
      resolved = await fetchFromAirLabs(flightIata, airLabsKey);
    }

    if (!resolved) {
      return jsonResponse({
        ok: false,
        error: 'Flight route not found for this flight number',
        flight: null,
      });
    }

    await supabase.from('flight_routes').upsert(
      {
        ...resolved,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'flight_iata' },
    );

    return jsonResponse({
      ok: true,
      cached: false,
      flight: resolved,
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err instanceof Error ? err.message : 'Lookup error',
      flight: null,
    });
  }
});
