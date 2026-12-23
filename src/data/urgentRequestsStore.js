import { supabase } from '../lib/supabaseClient';

const OWNER_TOKENS_KEY = 'catchyourtrip_urgent_owners_v1';
const URGENT_SELECT_COLS =
  'id, host_id, mode, origin, destination, journey_date, requester_name, whatsapp_phone, created_at';

function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function readOwnerTokens() {
  try {
    const raw = localStorage.getItem(OWNER_TOKENS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveOwnerToken(id, token) {
  try {
    const map = readOwnerTokens();
    map[id] = token;
    localStorage.setItem(OWNER_TOKENS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

function removeOwnerToken(id) {
  try {
    const map = readOwnerTokens();
    delete map[id];
    localStorage.setItem(OWNER_TOKENS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

function generateOwnerToken() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

function mapRowToRequest(row) {
  return {
    id: row.id,
    hostId: row.host_id || null,
    mode: row.mode || 'train',
    from: row.origin,
    to: row.destination,
    date: row.journey_date,
    requesterName: row.requester_name,
    phone: row.whatsapp_phone,
    createdAt: row.created_at,
  };
}

export function isOwnUrgentRequest(request, currentUser) {
  if (!request || !currentUser) return false;
  if (currentUser.id && request.hostId && request.hostId === currentUser.id) {
    return true;
  }
  return Boolean(currentUser.phone && currentUser.phone === request.phone);
}

export async function loadActiveUrgentRequests() {
  const today = getTodayIsoDate();

  // Delete past-date urgent requests straight from Supabase DB
  await supabase
    .from('urgent_requests')
    .delete()
    .lt('journey_date', today);

  const { data, error } = await supabase
    .from('urgent_requests')
    .select(URGENT_SELECT_COLS)
    .gte('journey_date', today)
    .order('journey_date', { ascending: true })
    .order('created_at', { ascending: false });

  if (error || !data) {
    return [];
  }

  return data.map(mapRowToRequest);
}

const ALLOWED_MODES = ['train', 'bus', 'cab', 'movie', 'event', 'hotel', 'voucher'];

export async function addUrgentRequest({
  hostId,
  mode = 'train',
  from,
  to,
  date,
  name,
  phone,
}) {
  if (!hostId) {
    return {
      ok: false,
      error: 'please sign in first to post an urgent request.',
    };
  }

  const today = getTodayIsoDate();
  const ownerToken = generateOwnerToken();
  const cleanMode = ALLOWED_MODES.includes(mode) ? mode : 'train';

  // Keep DB clean by removing expired rows before inserting
  await supabase
    .from('urgent_requests')
    .delete()
    .lt('journey_date', today);

  const { data, error } = await supabase
    .from('urgent_requests')
    .insert({
      host_id: hostId,
      mode: cleanMode,
      origin: from.trim(),
      destination: to.trim(),
      journey_date: date,
      requester_name: name.trim(),
      whatsapp_phone: phone.trim(),
      owner_token: ownerToken,
    })
    .select(URGENT_SELECT_COLS)
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: 'could not post urgent request — please check details and try again.',
    };
  }

  saveOwnerToken(data.id, ownerToken);
  return { ok: true, request: mapRowToRequest(data) };
}

export async function closeUrgentRequest(id, currentUser) {
  const tokens = readOwnerTokens();
  const ownerToken = tokens[id] || '';

  const { data, error } = await supabase.rpc('close_urgent_request', {
    p_id: id,
    p_host_id: currentUser?.id || null,
    p_owner_token: ownerToken,
    p_phone: currentUser?.phone || '',
  });

  if (error || !data) {
    return false;
  }

  removeOwnerToken(id);
  return true;
}
