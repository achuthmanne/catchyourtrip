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
  const cleanPhone = String(phone || '').trim();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const accessToken = session?.access_token || '';
  if (!accessToken || !cleanPhone) {
    return { ok: false, verified: false };
  }

  try {
    const res = await fetch(
      `/api/whatsapp-verify?phone=${encodeURIComponent(cleanPhone)}&_t=${Date.now()}`,
      {
        method: 'GET',
        cache: 'no-store',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );
    const data = await res.json().catch(() => ({}));
    if (res.ok && data?.ok && data?.verified) {
      return data;
    }
  } catch {
    // Fall through to direct Supabase check
  }

  // Fallback: read directly from Supabase in case serverless response was stale or interrupted
  try {
    const { data: hostRow } = await supabase
      .from('hosts')
      .select('phone, whatsapp_verified, verified_phones')
      .eq('auth_user_id', session.user.id)
      .maybeSingle();

    if (hostRow) {
      const phones = Array.isArray(hostRow.verified_phones)
        ? hostRow.verified_phones
        : [];
      const isVerified =
        phones.includes(cleanPhone) ||
        (Boolean(hostRow.whatsapp_verified) && hostRow.phone === cleanPhone);
      if (isVerified) {
        return {
          ok: true,
          verified: true,
          phone: hostRow.phone || cleanPhone,
          whatsappVerified: true,
          verifiedPhones: phones.includes(cleanPhone)
            ? phones
            : [...phones, cleanPhone],
        };
      }
    }
  } catch {
    // Ignore direct fallback errors
  }

  return { ok: true, verified: false };
}
