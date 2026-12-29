import { getSupabaseAdminCreds, supabaseAdminFetch } from './_emailShared.js';

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const MODES = ['train', 'bus', 'cab', 'movie', 'event', 'hotel', 'voucher'];

function toIstDateString(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

async function verifyBearerUser(accessToken) {
  const { url, serviceKey } = getSupabaseAdminCreds();
  const anonKey =
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    serviceKey;
  if (!url || !anonKey || !accessToken) return null;

  const res = await fetch(`${url}/auth/v1/user`, {
    method: 'GET',
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) return null;
  const user = await res.json().catch(() => null);
  return user?.id ? user : null;
}

async function fetchAllAuthUsers(url, serviceKey) {
  const users = [];
  let reportedTotal = null;
  const perPage = 100;

  for (let page = 1; page <= 25; page += 1) {
    const res = await fetch(
      `${url}/auth/v1/admin/users?page=${page}&per_page=${perPage}`,
      {
        method: 'GET',
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
      },
    );

    if (!res.ok) break;
    const json = await res.json().catch(() => null);
    const batch = Array.isArray(json?.users) ? json.users : [];
    if (typeof json?.total === 'number') {
      reportedTotal = json.total;
    }
    users.push(...batch);
    if (batch.length < perPage) break;
  }

  return {
    users,
    totalCount:
      typeof reportedTotal === 'number'
        ? Math.max(reportedTotal, users.length)
        : users.length,
  };
}

function resolveAuthProvider(authUser) {
  const provider = authUser?.app_metadata?.provider;
  if (provider) return String(provider).toLowerCase();
  if (Array.isArray(authUser?.identities) && authUser.identities[0]?.provider) {
    return String(authUser.identities[0].provider).toLowerCase();
  }
  return 'email';
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, private');

  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const { url, serviceKey } = getSupabaseAdminCreds();
  if (!url || !serviceKey) {
    return res.status(500).json({
      ok: false,
      error: 'Server configuration incomplete (missing Supabase service key)',
    });
  }

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : '';
  const authUser = await verifyBearerUser(token);
  if (!authUser) {
    return res.status(404).json({ ok: false, error: 'Not found' });
  }

  const hostLookup = await supabaseAdminFetch(
    `hosts?select=id,auth_user_id,name,email,role&auth_user_id=eq.${encodeURIComponent(
      authUser.id,
    )}&limit=1`,
  );

  if (!hostLookup.ok) {
    return res.status(404).json({ ok: false, error: 'Not found' });
  }

  const callerHost = Array.isArray(hostLookup.data) ? hostLookup.data[0] : null;
  const callerEmail = String(authUser.email || callerHost?.email || '')
    .trim()
    .toLowerCase();

  const configuredAdmins = String(process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  const isRoleAdmin = callerHost?.role === 'admin';
  const matchesEnvAllowlist =
    configuredAdmins.length === 0 || configuredAdmins.includes(callerEmail);

  if (!isRoleAdmin || !matchesEnvAllowlist) {
    return res.status(404).json({ ok: false, error: 'Not found' });
  }

  const [authData, hostsRes, ticketsRes, urgentRes] = await Promise.all([
    fetchAllAuthUsers(url, serviceKey),
    supabaseAdminFetch(
      'hosts?select=id,auth_user_id,name,email,phone,role,whatsapp_verified,terms_accepted_at,created_at&order=created_at.desc&limit=1000',
    ),
    supabaseAdminFetch(
      'tickets?select=id,host_id,mode,service_name,origin,destination,price,availability,journey_date,whatsapp_verified,host_name,is_hidden,created_at&order=created_at.desc&limit=2000',
    ),
    supabaseAdminFetch(
      'urgent_requests?select=id,mode,journey_date,created_at&limit=1000',
    ),
  ]);

  const hosts = Array.isArray(hostsRes.data) ? hostsRes.data : [];
  const tickets = Array.isArray(ticketsRes.data) ? ticketsRes.data : [];
  const urgentRequests = Array.isArray(urgentRes.data) ? urgentRes.data : [];

  const todayIst = toIstDateString(new Date());
  const sevenDaysAgoMs = Date.now() - SEVEN_DAYS_MS;

  const ticketCountByHostId = new Map();
  for (const t of tickets) {
    if (t.host_id) {
      ticketCountByHostId.set(
        t.host_id,
        (ticketCountByHostId.get(t.host_id) || 0) + 1,
      );
    }
  }

  const hostsByAuthId = new Map();
  const hostsByEmail = new Map();
  for (const row of hosts) {
    if (row.auth_user_id) hostsByAuthId.set(row.auth_user_id, row);
    if (row.email) hostsByEmail.set(String(row.email).toLowerCase(), row);
  }

  const seenUserKeys = new Set();
  const combinedUsers = [];

  for (const u of authData.users) {
    const emailLower = String(u.email || '').trim().toLowerCase();
    const matchedHost =
      hostsByAuthId.get(u.id) || (emailLower ? hostsByEmail.get(emailLower) : null);
    const meta = u.user_metadata || {};

    seenUserKeys.add(u.id);
    if (matchedHost?.id) seenUserKeys.add(`host:${matchedHost.id}`);

    combinedUsers.push({
      id: u.id,
      name:
        matchedHost?.name ||
        meta.full_name ||
        meta.name ||
        emailLower.split('@')[0] ||
        'User',
      email: emailLower || matchedHost?.email || '—',
      provider: resolveAuthProvider(u),
      role: matchedHost?.role === 'admin' ? 'admin' : 'user',
      whatsappVerified: Boolean(matchedHost?.whatsapp_verified),
      phone: matchedHost?.phone || '',
      termsAccepted: Boolean(matchedHost?.terms_accepted_at),
      ticketsCount: matchedHost?.id
        ? ticketCountByHostId.get(matchedHost.id) || 0
        : 0,
      createdAt: u.created_at || matchedHost?.created_at || '',
      lastSignInAt: u.last_sign_in_at || '',
    });
  }

  for (const h of hosts) {
    if (seenUserKeys.has(`host:${h.id}`)) continue;
    combinedUsers.push({
      id: h.auth_user_id || h.id,
      name: h.name || 'User',
      email: String(h.email || '—').toLowerCase(),
      provider: 'host-profile',
      role: h.role === 'admin' ? 'admin' : 'user',
      whatsappVerified: Boolean(h.whatsapp_verified),
      phone: h.phone || '',
      termsAccepted: Boolean(h.terms_accepted_at),
      ticketsCount: ticketCountByHostId.get(h.id) || 0,
      createdAt: h.created_at || '',
      lastSignInAt: '',
    });
  }

  combinedUsers.sort((a, b) =>
    String(b.createdAt || '').localeCompare(String(a.createdAt || '')),
  );

  const newUsersToday = combinedUsers.filter(
    (u) => u.createdAt && toIstDateString(u.createdAt) === todayIst,
  ).length;
  const newUsersLast7Days = combinedUsers.filter((u) => {
    if (!u.createdAt) return false;
    const ms = Date.parse(u.createdAt);
    return !Number.isNaN(ms) && ms >= sevenDaysAgoMs;
  }).length;

  const byMode = Object.fromEntries(MODES.map((m) => [m, 0]));
  let ticketsActive = 0;
  let ticketsOnHold = 0;
  let ticketsSold = 0;
  let ticketsHidden = 0;

  for (const t of tickets) {
    const isSold = t.availability === 'sold';
    const isFutureOrToday = !t.journey_date || t.journey_date >= todayIst;
    if (t.is_hidden) ticketsHidden += 1;
    if (isSold) {
      ticketsSold += 1;
    } else if (isFutureOrToday && !t.is_hidden) {
      ticketsActive += 1;
      if (t.availability === 'on hold') ticketsOnHold += 1;
      if (Object.hasOwn(byMode, t.mode)) {
        byMode[t.mode] += 1;
      }
    }
  }

  const urgentRequestsActive = urgentRequests.filter(
    (r) => !r.journey_date || r.journey_date >= todayIst,
  ).length;

  // Build 14-day IST growth series (users signed up + tickets posted per day)
  const dailyMap = new Map();
  const nowIstBase = Date.parse(`${todayIst}T00:00:00Z`);
  for (let offset = 13; offset >= 0; offset -= 1) {
    const dayDate = new Date(nowIstBase - offset * 24 * 60 * 60 * 1000);
    const iso = dayDate.toISOString().slice(0, 10);
    const label = dayDate.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });
    dailyMap.set(iso, { date: iso, label, users: 0, tickets: 0 });
  }
  for (const u of combinedUsers) {
    const day = u.createdAt ? toIstDateString(u.createdAt) : '';
    if (dailyMap.has(day)) {
      dailyMap.get(day).users += 1;
    }
  }
  for (const t of tickets) {
    const day = t.created_at ? toIstDateString(t.created_at) : '';
    if (dailyMap.has(day)) {
      dailyMap.get(day).tickets += 1;
    }
  }

  const activeSellersCount = combinedUsers.filter(
    (u) => u.ticketsCount > 0,
  ).length;

  const recentListings = tickets.slice(0, 40).map((t) => ({
    id: t.id,
    mode: t.mode,
    serviceName: t.service_name,
    from: t.origin,
    to: t.destination,
    price: t.price,
    date: t.journey_date,
    availability: t.availability,
    whatsappVerified: Boolean(t.whatsapp_verified),
    hostName: t.host_name || 'Seller',
    isHidden: Boolean(t.is_hidden),
    createdAt: t.created_at,
  }));

  return res.status(200).json({
    ok: true,
    generatedAt: new Date().toISOString(),
    admin: {
      name: callerHost?.name || 'Admin',
      email: callerEmail,
      role: 'admin',
    },
    counts: {
      totalUsers: Math.max(authData.totalCount, combinedUsers.length),
      authUsersCount: authData.totalCount,
      hostsCount: hosts.length,
      adminsCount: hosts.filter((h) => h.role === 'admin').length,
      verifiedSellersCount: hosts.filter((h) => h.whatsapp_verified).length,
      activeSellersCount,
      termsAcceptedCount: hosts.filter((h) => Boolean(h.terms_accepted_at)).length,
      newUsersToday,
      newUsersLast7Days,
      ticketsTotal: tickets.length,
      ticketsActive,
      ticketsOnHold,
      ticketsSold,
      ticketsHidden,
      urgentRequestsActive,
      byMode,
    },
    dailyActivity: Array.from(dailyMap.values()),
    recentListings,
    users: combinedUsers,
  });
}
