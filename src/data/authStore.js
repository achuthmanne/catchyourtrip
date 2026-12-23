import { supabase } from '../lib/supabaseClient';
import { triggerWelcomeEmailOnce } from './emailStore';

const LEGACY_KEYS = [
  'catchyourtrip_tickets_v1',
  'catchyourtrip_users_v1',
  'catchyourtrip_session_v1',
];

const OAUTH_RETURN_KEY = 'cyt_oauth_return_screen';
const EMAIL_CONFIRM_RETURN_KEY = 'cyt_email_confirm_screen';

export function clearLegacyLocalStorage() {
  try {
    LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch {
    // Ignore storage access errors
  }
}

export function consumePendingOAuthScreen() {
  try {
    const target = sessionStorage.getItem(OAUTH_RETURN_KEY);
    if (target) {
      sessionStorage.removeItem(OAUTH_RETURN_KEY);
      return target;
    }

    const rawEmailReturn = localStorage.getItem(EMAIL_CONFIRM_RETURN_KEY);
    if (rawEmailReturn) {
      localStorage.removeItem(EMAIL_CONFIRM_RETURN_KEY);
      const parsed = JSON.parse(rawEmailReturn);
      if (
        parsed?.screen &&
        Date.now() - Number(parsed.ts || 0) < 30 * 60 * 1000
      ) {
        return parsed.screen;
      }
    }
    return '';
  } catch {
    return '';
  }
}

function mapHostRowToUser(row, authUser = null) {
  const meta = authUser?.user_metadata || {};
  return {
    id: row?.id || authUser?.id,
    authUserId: row?.auth_user_id || authUser?.id || null,
    name:
      row?.name ||
      meta.full_name ||
      meta.name ||
      authUser?.email?.split('@')[0] ||
      'Verified Traveler',
    email: row?.email || authUser?.email || '',
    avatarUrl: row?.avatar_url || meta.avatar_url || meta.picture || '',
    phone: row?.phone || '',
    whatsappVerified: Boolean(row?.whatsapp_verified),
    verifiedPhones: Array.isArray(row?.verified_phones)
      ? row.verified_phones
      : row?.whatsapp_verified && row?.phone
        ? [row.phone]
        : [],
    createdAt: row?.created_at || authUser?.created_at || '',
  };
}

export async function signInWithGoogle(returnScreen = 'host') {
  const targetReturn =
    typeof window !== 'undefined' &&
    window.location.pathname &&
    window.location.pathname !== '/'
      ? window.location.pathname
      : returnScreen;

  try {
    sessionStorage.setItem(OAUTH_RETURN_KEY, targetReturn);
  } catch {
    // Ignore storage errors
  }

  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
      queryParams: {
        prompt: 'select_account',
      },
    },
  });

  if (error) {
    try {
      sessionStorage.removeItem(OAUTH_RETURN_KEY);
    } catch {
      // Ignore
    }
    return {
      ok: false,
      error:
        error.message ||
        'could not start google sign-in — check supabase google provider settings.',
    };
  }

  return { ok: true };
}

const inflightHostSyncs = new Map();

async function syncHostFromAuthUserInternal(authUser, fallbackName = '') {
  if (!authUser) return null;

  const meta = authUser.user_metadata || {};
  const cleanName = (
    fallbackName ||
    meta.full_name ||
    meta.name ||
    authUser.email?.split('@')[0] ||
    'Host'
  ).trim();
  const cleanEmail = (authUser.email || '').trim().toLowerCase();
  const avatarUrl = meta.avatar_url || meta.picture || '';

  const selectCols =
    'id, auth_user_id, name, email, avatar_url, phone, whatsapp_verified, verified_phones, welcome_email_sent, created_at';
  const legacySelectCols =
    'id, auth_user_id, name, email, avatar_url, phone, whatsapp_verified, welcome_email_sent, created_at';

  let { data: existingByAuth, error: authLookupErr } = await supabase
    .from('hosts')
    .select(selectCols)
    .eq('auth_user_id', authUser.id)
    .maybeSingle();

  if (authLookupErr && authLookupErr.code === '42703') {
    const legacyRes = await supabase
      .from('hosts')
      .select(legacySelectCols)
      .eq('auth_user_id', authUser.id)
      .maybeSingle();
    existingByAuth = legacyRes.data;
    authLookupErr = legacyRes.error;
  }

  if (!authLookupErr && existingByAuth) {
    triggerWelcomeEmailOnce(existingByAuth, authUser);
    return mapHostRowToUser(existingByAuth, authUser);
  }

  if (authLookupErr && authLookupErr.code === '42703') {
    triggerWelcomeEmailOnce(null, authUser);
    return mapHostRowToUser(null, authUser);
  }

  if (cleanEmail) {
    const { data: existingByEmail } = await supabase
      .from('hosts')
      .select(legacySelectCols)
      .eq('email', cleanEmail)
      .maybeSingle();

    if (existingByEmail) {
      const { data: updated } = await supabase
        .from('hosts')
        .update({
          auth_user_id: authUser.id,
          name: existingByEmail.name || cleanName,
          avatar_url: avatarUrl || existingByEmail.avatar_url || '',
        })
        .eq('id', existingByEmail.id)
        .select(selectCols)
        .single();

      const resolvedRow = updated || existingByEmail;
      triggerWelcomeEmailOnce(resolvedRow, authUser);
      return mapHostRowToUser(resolvedRow, authUser);
    }
  }

  const { data: created, error: insertErr } = await supabase
    .from('hosts')
    .insert({
      auth_user_id: authUser.id,
      name: cleanName,
      email: cleanEmail || null,
      avatar_url: avatarUrl || null,
      phone: null,
      whatsapp_verified: false,
      welcome_email_sent: false,
    })
    .select(selectCols)
    .single();

  if (insertErr) {
    const { data: retryRow } = await supabase
      .from('hosts')
      .select(selectCols)
      .eq('auth_user_id', authUser.id)
      .maybeSingle();
    if (retryRow) {
      triggerWelcomeEmailOnce(retryRow, authUser);
      return mapHostRowToUser(retryRow, authUser);
    }
    triggerWelcomeEmailOnce(null, authUser);
    return mapHostRowToUser(null, authUser);
  }

  triggerWelcomeEmailOnce(created, authUser);
  return mapHostRowToUser(created, authUser);
}

export async function syncHostFromAuthUser(authUser, fallbackName = '') {
  if (!authUser?.id) return null;
  const existingPromise = inflightHostSyncs.get(authUser.id);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = syncHostFromAuthUserInternal(authUser, fallbackName).finally(
    () => {
      inflightHostSyncs.delete(authUser.id);
    },
  );
  inflightHostSyncs.set(authUser.id, promise);
  return promise;
}

export async function signUpWithEmailPassword({
  name,
  email,
  password,
  returnScreen = 'host',
}) {
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();
  const targetReturn =
    typeof window !== 'undefined' &&
    window.location.pathname &&
    window.location.pathname !== '/'
      ? window.location.pathname
      : returnScreen;

  try {
    localStorage.setItem(
      EMAIL_CONFIRM_RETURN_KEY,
      JSON.stringify({ screen: targetReturn, ts: Date.now() }),
    );
  } catch {
    // Ignore storage access errors
  }

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      data: {
        full_name: cleanName,
      },
      emailRedirectTo: window.location.origin,
    },
  });

  if (error) {
    return {
      ok: false,
      error: error.message || 'could not create account — please try again.',
    };
  }

  if (
    Array.isArray(data?.user?.identities) &&
    data.user.identities.length === 0
  ) {
    return {
      ok: false,
      error:
        'an account with this email already exists — switch to sign in or continue with google.',
    };
  }

  if (data?.user && !data?.session) {
    return {
      ok: false,
      needsEmailConfirm: true,
      email: cleanEmail,
    };
  }

  if (!data?.session?.user) {
    return {
      ok: false,
      error: 'could not complete sign up — please try again.',
    };
  }

  const user = await syncHostFromAuthUser(data.session.user, cleanName);
  return { ok: true, user };
}

export async function resendSignupConfirmationEmail(email) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) {
    return { ok: false, error: 'missing email address.' };
  }

  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: cleanEmail,
    options: {
      emailRedirectTo: window.location.origin,
    },
  });

  if (error) {
    return {
      ok: false,
      error: error.message || 'could not resend confirmation email.',
    };
  }

  return { ok: true };
}

export async function signInWithEmailPassword({ email, password }) {
  const cleanEmail = email.trim().toLowerCase();

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });

  if (error || !data?.user) {
    return {
      ok: false,
      error:
        error?.message || 'invalid email or password — please check and try again.',
    };
  }

  const user = await syncHostFromAuthUser(data.user);
  return { ok: true, user };
}

export async function sendPasswordResetEmail(email) {
  const cleanEmail = email.trim().toLowerCase();
  const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
    redirectTo: window.location.origin,
  });

  if (error) {
    return {
      ok: false,
      error: error.message || 'could not send reset email — please try again.',
    };
  }

  return { ok: true };
}

export async function updateAccountPassword(newPassword) {
  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) {
    return {
      ok: false,
      error:
        error.message || 'could not update password — please try again.',
    };
  }

  return { ok: true };
}

export async function signOutAccount() {
  try {
    sessionStorage.removeItem(OAUTH_RETURN_KEY);
  } catch {
    // Ignore
  }
  await supabase.auth.signOut();
}
