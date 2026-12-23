import { supabase } from '../lib/supabaseClient';

async function getAccessToken() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token || '';
}

export async function startWhatsAppVerification(phone) {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return {
      ok: false,
      needsAuth: true,
      error: 'Please sign in first to verify your WhatsApp number.',
    };
  }

  try {
    const res = await fetch('/api/whatsapp-verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ phone }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) {
      return {
        ok: false,
        notConfigured: Boolean(data?.notConfigured),
        error: data?.error || 'Could not start WhatsApp verification.',
      };
    }

    return data;
  } catch {
    return {
      ok: false,
      error: 'Network error starting verification — please try again.',
    };
  }
}

export async function checkWhatsAppVerificationStatus(phone) {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { ok: false, verified: false };
  }

  try {
    const res = await fetch(
      `/api/whatsapp-verify?phone=${encodeURIComponent(phone)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );
    const data = await res.json().catch(() => ({}));
    return res.ok && data?.ok ? data : { ok: false, verified: false };
  } catch {
    return { ok: false, verified: false };
  }
}
