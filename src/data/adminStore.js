import { supabase } from '../lib/supabaseClient';

export async function fetchAdminMetrics() {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const token = session?.access_token;
  if (!token) {
    return {
      ok: false,
      status: 401,
      error: 'Please sign in to access the admin console.',
    };
  }

  try {
    const res = await fetch('/api/admin-metrics', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.ok) {
      return {
        ok: false,
        status: res.status,
        code: json?.code || '',
        error: json?.error || 'Could not load admin metrics.',
      };
    }
    return { ok: true, status: 200, data: json };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'Network error while reaching /api/admin-metrics.',
    };
  }
}
