import crypto from 'node:crypto';

function getSupabaseAdminConfig() {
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

async function verifySupabaseUser(accessToken) {
  const { url, anonKey } = getSupabaseAdminConfig();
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

async function supabaseAdminRest(path, options = {}) {
  const { url, serviceKey } = getSupabaseAdminConfig();
  if (!url || !serviceKey) {
    throw new Error('Missing Supabase server credentials');
  }

  const res = await fetch(`${url}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { ok: res.ok, status: res.status, data };
}

async function getOrCreateHostForUser(authUser) {
  const cols = 'id,auth_user_id,name,email,phone,whatsapp_verified,verified_phones';
  const byAuth = await supabaseAdminRest(
    `hosts?select=${cols}&auth_user_id=eq.${encodeURIComponent(authUser.id)}&limit=1`,
  );

  if (byAuth.ok && Array.isArray(byAuth.data) && byAuth.data[0]) {
    return byAuth.data[0];
  }

  const meta = authUser.user_metadata || {};
  const cleanName = (
    meta.full_name ||
    meta.name ||
    authUser.email?.split('@')[0] ||
    'Verified Traveler'
  ).trim();

  const created = await supabaseAdminRest('hosts', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      auth_user_id: authUser.id,
      name: cleanName,
      email: authUser.email?.toLowerCase() || null,
      avatar_url: meta.avatar_url || meta.picture || null,
      whatsapp_verified: false,
      verified_phones: [],
    }),
  });

  return created.ok && Array.isArray(created.data) ? created.data[0] : null;
}

function generateVerificationCode() {
  const num = crypto.randomInt(100000, 999999);
  return `CYT-${num}`;
}

export default async function handler(req, res) {
  const { url, serviceKey } = getSupabaseAdminConfig();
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
  const authUser = await verifySupabaseUser(token);
  if (!authUser) {
    return res.status(401).json({ ok: false, error: 'Unauthorized' });
  }

  const host = await getOrCreateHostForUser(authUser);
  if (!host) {
    return res.status(500).json({
      ok: false,
      error: 'Could not resolve host profile — check SQL migration.',
    });
  }

  const verifiedPhones = Array.isArray(host.verified_phones)
    ? host.verified_phones
    : [];

  if (req.method === 'GET') {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('CDN-Cache-Control', 'no-store');
    res.setHeader('Vercel-CDN-Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    const cleanPhone = String(req.query?.phone || '').trim();
    let isAlreadyInHost =
      Boolean(cleanPhone) &&
      (verifiedPhones.includes(cleanPhone) ||
        (Boolean(host.whatsapp_verified) && host.phone === cleanPhone));

    let nextVerifiedPhones = verifiedPhones;
    let nextWhatsappVerified = Boolean(host.whatsapp_verified);

    // Belt-and-suspenders: also check whatsapp_verifications directly in case hosts update lagged
    if (cleanPhone && !isAlreadyInHost) {
      const verCheck = await supabaseAdminRest(
        `whatsapp_verifications?select=id&host_id=eq.${encodeURIComponent(host.id)}&phone=eq.${encodeURIComponent(cleanPhone)}&status=eq.verified&limit=1`,
      );
      if (verCheck.ok && Array.isArray(verCheck.data) && verCheck.data[0]) {
        isAlreadyInHost = true;
        nextWhatsappVerified = true;
        nextVerifiedPhones = verifiedPhones.includes(cleanPhone)
          ? verifiedPhones
          : [...verifiedPhones, cleanPhone];
        await supabaseAdminRest(`hosts?id=eq.${encodeURIComponent(host.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({
            phone: cleanPhone,
            whatsapp_verified: true,
            verified_phones: nextVerifiedPhones,
          }),
        });
        await supabaseAdminRest(
          `tickets?host_id=eq.${encodeURIComponent(host.id)}&whatsapp_phone=eq.${encodeURIComponent(cleanPhone)}`,
          {
            method: 'PATCH',
            body: JSON.stringify({ whatsapp_verified: true }),
          },
        );
      }
    }

    return res.status(200).json({
      ok: true,
      verified: Boolean(cleanPhone && isAlreadyInHost),
      phone: host.phone || (isAlreadyInHost ? cleanPhone : ''),
      whatsappVerified: nextWhatsappVerified,
      verifiedPhones: nextVerifiedPhones,
    });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const body =
    typeof req.body === 'string'
      ? JSON.parse(req.body || '{}')
      : req.body || {};
  const cleanPhone = String(body.phone || '').trim();

  if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    return res.status(400).json({
      ok: false,
      error: 'Enter a valid 10-digit WhatsApp number.',
    });
  }

  // Already verified earlier for this exact phone number
  if (
    verifiedPhones.includes(cleanPhone) ||
    (Boolean(host.whatsapp_verified) && host.phone === cleanPhone)
  ) {
    await supabaseAdminRest(
      `tickets?host_id=eq.${encodeURIComponent(host.id)}&whatsapp_phone=eq.${encodeURIComponent(cleanPhone)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ whatsapp_verified: true }),
      },
    );

    return res.status(200).json({
      ok: true,
      alreadyVerified: true,
      verifiedPhones: verifiedPhones.includes(cleanPhone)
        ? verifiedPhones
        : [...verifiedPhones, cleanPhone],
    });
  }

  const waBusinessNumber = String(
    process.env.WHATSAPP_BUSINESS_NUMBER || '',
  ).replace(/\D/g, '');
  if (!waBusinessNumber) {
    return res.status(200).json({
      ok: false,
      notConfigured: true,
      error:
        'WhatsApp verification number is not configured on the server yet.',
    });
  }

  // Reuse active unexpired pending code if > 5 mins remaining
  const fiveMinsFromNow = new Date(Date.now() + 5 * 60 * 1000).toISOString();
  const existingPending = await supabaseAdminRest(
    `whatsapp_verifications?select=id,code,expires_at&host_id=eq.${encodeURIComponent(host.id)}&phone=eq.${encodeURIComponent(cleanPhone)}&status=eq.pending&expires_at=gt.${encodeURIComponent(fiveMinsFromNow)}&order=created_at.desc&limit=1`,
  );

  let code = '';
  let expiresAt = '';

  if (
    existingPending.ok &&
    Array.isArray(existingPending.data) &&
    existingPending.data[0]
  ) {
    code = existingPending.data[0].code;
    expiresAt = existingPending.data[0].expires_at;
  } else {
    // Expire older pending attempts for same host + phone
    await supabaseAdminRest(
      `whatsapp_verifications?host_id=eq.${encodeURIComponent(host.id)}&phone=eq.${encodeURIComponent(cleanPhone)}&status=eq.pending`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status: 'expired' }),
      },
    );

    code = generateVerificationCode();
    expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

    const insertRes = await supabaseAdminRest('whatsapp_verifications', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({
        host_id: host.id,
        phone: cleanPhone,
        code,
        status: 'pending',
        expires_at: expiresAt,
      }),
    });

    if (!insertRes.ok) {
      return res.status(500).json({
        ok: false,
        error:
          'Could not create verification challenge — check whatsapp_verifications table.',
      });
    }
  }

  const messageText = `VERIFY ${code}`;
  const waLink = `https://wa.me/${waBusinessNumber}?text=${encodeURIComponent(messageText)}`;

  return res.status(200).json({
    ok: true,
    alreadyVerified: false,
    code,
    messageText,
    waNumber: waBusinessNumber,
    waLink,
    expiresAt,
  });
}
