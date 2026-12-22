import { supabase } from '../lib/supabaseClient';

const WELCOME_SENT_PREFIX = 'cyt_welcome_sent_';

async function postTransactionalEmail(payload) {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    const accessToken = session?.access_token;
    if (!accessToken) return { ok: false, skipped: true };

    const response = await fetch('/api/send-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) return { ok: false };
    return await response.json();
  } catch {
    return { ok: false };
  }
}

export async function triggerWelcomeEmailOnce(hostRow, authUser) {
  if (!authUser?.id || !authUser?.email) return;
  if (hostRow?.welcome_email_sent) return;

  const storageKey = `${WELCOME_SENT_PREFIX}${authUser.id}`;
  try {
    if (localStorage.getItem(storageKey) === '1') {
      return;
    }
    localStorage.setItem(storageKey, '1');
  } catch {
    // Ignore storage restriction
  }

  const res = await postTransactionalEmail({ type: 'welcome' });
  if (res?.ok && hostRow?.id) {
    await supabase
      .from('hosts')
      .update({ welcome_email_sent: true })
      .eq('id', hostRow.id);
  } else if (!res?.ok && !res?.skipped) {
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // Ignore
    }
  }
}

export async function sendUnverifiedWhatsAppAlert(ticket) {
  if (!ticket) return;
  await postTransactionalEmail({
    type: 'unverified_whatsapp_alert',
    ticket: {
      mode: ticket.mode,
      serviceName: ticket.serviceName,
      from: ticket.from,
      to: ticket.to,
      date: ticket.date,
      phone: ticket.phone,
    },
  });
}
