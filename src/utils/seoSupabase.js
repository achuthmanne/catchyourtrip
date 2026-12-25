import { getTodayIstIsoDate, isTicketExpired } from './expiry.js';

export { getTodayIstIsoDate };

function getSupabaseServerConfig() {
  const url =
    process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    '';
  const anonKey =
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    '';
  return { url, serviceKey, anonKey };
}

async function querySupabaseRest(path, apiKey) {
  const { url } = getSupabaseServerConfig();
  if (!url || !apiKey) return { ok: false, data: null };

  const res = await fetch(`${url}/rest/v1/${path}`, {
    method: 'GET',
    headers: {
      apikey: apiKey,
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    return { ok: false, data: null };
  }

  const data = await res.json().catch(() => null);
  return { ok: true, data };
}

export async function fetchAllLiveTicketsForSeo() {
  const { serviceKey, anonKey } = getSupabaseServerConfig();
  const today = getTodayIstIsoDate();

  if (serviceKey) {
    const res = await querySupabaseRest(
      `tickets?select=id,mode,service_name,origin,destination,journey_date,departure_time,seat_class,seat_preference,price,original_price,ticket_count,availability,is_hidden,whatsapp_verified,notes,created_at&availability=in.(available,on%20hold)&journey_date=gte.${today}&order=created_at.desc&limit=5000`,
      serviceKey,
    );
    if (res.ok && Array.isArray(res.data)) {
      return res.data.filter((row) => !row.is_hidden && !isTicketExpired(row));
    }
  }

  const key = serviceKey || anonKey;
  const fallbackRes = await querySupabaseRest(
    `active_tickets?select=id,mode,service_name,origin,destination,journey_date,departure_time,seat_class,seat_preference,price,original_price,ticket_count,availability,whatsapp_verified,notes,created_at&journey_date=gte.${today}&order=created_at.desc&limit=5000`,
    key,
  );

  return fallbackRes.ok && Array.isArray(fallbackRes.data)
    ? fallbackRes.data.filter((row) => !isTicketExpired(row))
    : [];
}

export async function fetchSingleLiveTicketForSeo(ticketId) {
  const cleanId = String(ticketId || '').trim();
  if (!cleanId) return null;

  const { serviceKey, anonKey } = getSupabaseServerConfig();
  const today = getTodayIstIsoDate();
  const encodedId = encodeURIComponent(cleanId);

  if (serviceKey) {
    const res = await querySupabaseRest(
      `tickets?select=id,mode,service_name,origin,destination,boarding_point,dropping_point,journey_date,departure_time,seat_class,seat_preference,ticket_status,price,original_price,ticket_count,availability,is_hidden,whatsapp_verified,host_name,notes,created_at&id=eq.${encodedId}&availability=in.(available,on%20hold)&journey_date=gte.${today}&limit=1`,
      serviceKey,
    );
    if (res.ok && Array.isArray(res.data)) {
      const row = res.data[0] || null;
      return row && !row.is_hidden && !isTicketExpired(row) ? row : null;
    }
  }

  const key = serviceKey || anonKey;
  const fallbackRes = await querySupabaseRest(
    `active_tickets?select=id,mode,service_name,origin,destination,boarding_point,dropping_point,journey_date,departure_time,seat_class,seat_preference,ticket_status,price,original_price,ticket_count,availability,whatsapp_verified,host_name,notes,created_at&id=eq.${encodedId}&journey_date=gte.${today}&limit=1`,
    key,
  );

  const fallbackRow =
    fallbackRes.ok && Array.isArray(fallbackRes.data)
      ? fallbackRes.data[0] || null
      : null;
  return fallbackRow && !isTicketExpired(fallbackRow) ? fallbackRow : null;
}
