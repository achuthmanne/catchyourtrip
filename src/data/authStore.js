import { supabase } from '../lib/supabaseClient';

const LEGACY_KEYS = [
  'catchyourtrip_tickets_v1',
  'catchyourtrip_users_v1',
  'catchyourtrip_session_v1',
];

export function clearLegacyLocalStorage() {
  try {
    LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch {
    // Ignore storage access errors
  }
}

export async function createHostAccount({ name, phone }) {
  const cleanName = name.trim();
  const cleanPhone = phone.trim();

  const { data: existing, error: lookupError } = await supabase
    .from('hosts')
    .select('id, name, phone, created_at')
    .eq('phone', cleanPhone)
    .maybeSingle();

  if (lookupError) {
    return {
      ok: false,
      error: 'could not connect to server — please try again.',
    };
  }

  if (existing) {
    return {
      ok: false,
      error: 'this whatsapp number already has an account — sign in instead.',
    };
  }

  const { data: created, error: insertError } = await supabase
    .from('hosts')
    .insert({ name: cleanName, phone: cleanPhone })
    .select('id, name, phone, created_at')
    .single();

  if (insertError || !created) {
    return {
      ok: false,
      error: 'could not create account — check your details and try again.',
    };
  }

  return { ok: true, user: created };
}

export async function signInHost({ phone }) {
  const cleanPhone = phone.trim();

  const { data: found, error } = await supabase
    .from('hosts')
    .select('id, name, phone, created_at')
    .eq('phone', cleanPhone)
    .maybeSingle();

  if (error) {
    return {
      ok: false,
      error: 'could not connect to server — please try again.',
    };
  }

  if (!found) {
    return {
      ok: false,
      notFound: true,
      error: 'no account found with this number — create one in 5 seconds.',
    };
  }

  return { ok: true, user: found };
}
