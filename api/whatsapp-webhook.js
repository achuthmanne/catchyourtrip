import crypto from 'node:crypto';

function getSupabaseAdminConfig() {
  const url =
    process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    '';
  return { url, serviceKey };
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

async function sendWhatsAppReply(toWaId, bodyText) {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN || '';
  if (!phoneNumberId || !accessToken || !toWaId) {
    console.warn('[whatsapp-webhook] Reply skipped: missing phoneNumberId/token/toWaId');
    return;
  }

  try {
    const replyRes = await fetch(`https://graph.facebook.com/v22.0/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: toWaId,
        type: 'text',
        text: { body: bodyText },
      }),
    });
    if (!replyRes.ok) {
      const errBody = await replyRes.text().catch(() => '');
      console.warn('[whatsapp-webhook] Meta reply failed:', replyRes.status, errBody);
    } else {
      console.log('[whatsapp-webhook] Confirmation reply sent');
    }
  } catch (err) {
    console.warn('[whatsapp-webhook] Meta reply error:', err?.message || err);
  }
}

function verifyMetaSignature(rawBody, signatureHeader, appSecret, parsedObj = null) {
  if (!appSecret) return true;
  if (!signatureHeader) return false;

  const candidates = [rawBody];
  if (parsedObj && typeof rawBody === 'string') {
    // Vercel parses req.body before our handler; Meta often escapes '/' as '\/'
    const escapedSlashes = rawBody.replace(/\//g, '\\/');
    if (escapedSlashes !== rawBody) {
      candidates.push(escapedSlashes);
    }
  }

  return candidates.some((candidate) => {
    const expected = `sha256=${crypto
      .createHmac('sha256', appSecret)
      .update(candidate)
      .digest('hex')}`;
    try {
      const a = Buffer.from(signatureHeader);
      const b = Buffer.from(expected);
      return a.length === b.length && crypto.timingSafeEqual(a, b);
    } catch {
      return false;
    }
  });
}

async function handleIncomingMessage(message) {
  const fromWa = String(message?.from || '').replace(/\D/g, '');
  const textBody = String(message?.text?.body || '');
  const match = textBody.match(/\b(CYT-\d{6})\b/i);
  console.log('[whatsapp-webhook] Text msg received, codeMatched:', Boolean(match));
  if (!fromWa || !match) return;

  const code = match[1].toUpperCase();
  const nowIso = new Date().toISOString();

  const lookup = await supabaseAdminRest(
    `whatsapp_verifications?select=id,host_id,phone,status,expires_at&code=eq.${encodeURIComponent(code)}&status=eq.pending&expires_at=gt.${encodeURIComponent(nowIso)}&limit=1`,
  );

  const record =
    lookup.ok && Array.isArray(lookup.data) ? lookup.data[0] : null;
  if (!record) {
    console.warn('[whatsapp-webhook] Code not pending/unexpired:', code, 'ok:', lookup.ok, 'status:', lookup.status);
    return;
  }

  // Enforce strict match: message must come from the exact +91 10-digit WhatsApp number being verified
  const matchesIndianPhone =
    fromWa === `91${record.phone}` || fromWa === record.phone;
  if (!matchesIndianPhone) {
    console.warn('[whatsapp-webhook] Sender phone mismatch for code:', code);
    await sendWhatsAppReply(
      fromWa,
      `Please send ${code} from +91 ${record.phone} to verify that number on catch your ticket.`,
    );
    return;
  }

  // 1. Mark verification code verified
  const verifyPatch = await supabaseAdminRest(
    `whatsapp_verifications?id=eq.${encodeURIComponent(record.id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'verified',
        verified_sender_wa: fromWa,
        verified_at: nowIso,
      }),
    },
  );
  console.log('[whatsapp-webhook] Marked verified in DB:', verifyPatch.ok, verifyPatch.status);

  // 2. Add phone to host's verified_phones array & update host primary verified state
  const hostRes = await supabaseAdminRest(
    `hosts?select=id,verified_phones&id=eq.${encodeURIComponent(record.host_id)}&limit=1`,
  );
  const hostRow =
    hostRes.ok && Array.isArray(hostRes.data) ? hostRes.data[0] : null;
  const existingPhones = Array.isArray(hostRow?.verified_phones)
    ? hostRow.verified_phones
    : [];
  const nextPhones = existingPhones.includes(record.phone)
    ? existingPhones
    : [...existingPhones, record.phone];

  await supabaseAdminRest(
    `hosts?id=eq.${encodeURIComponent(record.host_id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({
        phone: record.phone,
        whatsapp_verified: true,
        verified_phones: nextPhones,
      }),
    },
  );

  // 3. Mark all tickets by this host using this exact phone number as verified
  await supabaseAdminRest(
    `tickets?host_id=eq.${encodeURIComponent(record.host_id)}&whatsapp_phone=eq.${encodeURIComponent(record.phone)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ whatsapp_verified: true }),
    },
  );

  // 4. Free 24h window confirmation reply back to host's WhatsApp
  await sendWhatsAppReply(
    fromWa,
    `Verified! +91 ${record.phone} is now confirmed on catch your ticket. Your Verified Seller badge is active.`,
  );
}

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const mode = req.query?.['hub.mode'];
    const token = req.query?.['hub.verify_token'];
    const challenge = req.query?.['hub.challenge'];
    const expectedToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || '';

    if (
      mode === 'subscribe' &&
      expectedToken &&
      token === expectedToken &&
      challenge
    ) {
      return res.status(200).send(String(challenge));
    }

    return res.status(403).send('Forbidden');
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const rawBody =
    typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
  const appSecret = process.env.META_APP_SECRET || '';
  if (
    appSecret &&
    !verifyMetaSignature(
      rawBody,
      req.headers['x-hub-signature-256'],
      appSecret,
      typeof req.body === 'object' ? req.body : null,
    )
  ) {
    console.warn('[whatsapp-webhook] Signature mismatch on incoming POST');
    return res.status(401).json({ ok: false, error: 'Invalid signature' });
  }

  const payload =
    typeof req.body === 'string'
      ? JSON.parse(req.body || '{}')
      : req.body || {};

  const entries = Array.isArray(payload.entry) ? payload.entry : [];
  console.log('[whatsapp-webhook] Received webhook event entries:', entries.length);
  for (const entry of entries) {
    const changes = Array.isArray(entry?.changes) ? entry.changes : [];
    for (const change of changes) {
      const messages = Array.isArray(change?.value?.messages)
        ? change.value.messages
        : [];
      for (const msg of messages) {
        if (msg?.type === 'text') {
          await handleIncomingMessage(msg);
        }
      }
    }
  }

  return res.status(200).json({ received: true });
}
