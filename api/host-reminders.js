import { handleSchedule } from '@vercel/schedules';
import {
  EMAIL_BRAND_URL,
  buildEmailShell,
  buildStandardEmailFooter,
  escapeHtml,
  getSupabaseAdminCreds,
  sendEmailViaResend,
  supabaseAdminFetch,
} from './_emailShared.js';

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function toIstDateString(date = new Date()) {
  return new Date(date.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

function diffDaysFromIstToday(targetDateStr, todayIstStr) {
  if (!targetDateStr || !todayIstStr) return null;
  const targetMs = Date.parse(`${targetDateStr}T00:00:00Z`);
  const todayMs = Date.parse(`${todayIstStr}T00:00:00Z`);
  if (Number.isNaN(targetMs) || Number.isNaN(todayMs)) return null;
  return Math.round((targetMs - todayMs) / ONE_DAY_MS);
}

function formatHumanDate(dateStr) {
  if (!dateStr) return '—';
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function isRouteMode(mode) {
  const clean = String(mode || '').toLowerCase();
  return clean === 'train' || clean === 'bus' || clean === 'cab';
}

function getTicketPlaceHtml(ticket) {
  const fromVal = escapeHtml(ticket?.origin || '—');
  const toVal = escapeHtml(ticket?.destination || '—');
  if (isRouteMode(ticket?.mode)) {
    return `${fromVal}<span style="display:inline-block;padding:0 7px;font-family:Arial,sans-serif;font-weight:700;color:#ef233c;">&#8594;</span>${toVal}`;
  }
  return `${toVal} &middot; ${fromVal}`;
}

function buildVerifiedSellerBadgeHtml() {
  return `<table role="presentation" cellspacing="0" cellpadding="0" style="border-collapse:separate;">
    <tr>
      <td style="padding:3px 8px 3px 5px;border-radius:5px;background-color:#0a0a0a;border:1px solid #0a0a0a;">
        <table role="presentation" cellspacing="0" cellpadding="0">
          <tr>
            <td align="center" valign="middle" width="13" height="13" style="width:13px;height:13px;border-radius:3px;background-color:#16a34a;border:1px solid #22c55e;color:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:9px;font-weight:700;line-height:11px;text-align:center;">&#10003;</td>
            <td valign="middle" style="padding-left:5px;font-family:'Red Hat Display',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:10.5px;font-weight:700;line-height:1;letter-spacing:0.03em;color:#ffffff;white-space:nowrap;">verified seller</td>
          </tr>
        </table>
      </td>
    </tr>
  </table>`;
}

function buildTicketCardsHtml(tickets) {
  return tickets
    .map((ticket) => {
      const mode = escapeHtml(String(ticket?.mode || 'ticket').toLowerCase());
      const serviceName = escapeHtml(ticket?.service_name || 'Your listing');
      const dateLabel = ticket?.mode === 'voucher' ? 'Valid till' : 'Date';
      const dateVal = escapeHtml(formatHumanDate(ticket?.journey_date));
      const statusLabel = escapeHtml(
        String(ticket?.availability || 'available').toLowerCase(),
      );
      const verifiedBadge = ticket?.whatsapp_verified
        ? buildVerifiedSellerBadgeHtml()
        : '<span style="display:inline-block;padding:3px 8px;border-radius:999px;background-color:#fff5f6;border:1px solid #fecdd3;color:#ef233c;font-size:10.5px;font-weight:600;line-height:1.1;white-space:nowrap;">unverified</span>';

      return `<div style="padding:14px 16px;border-radius:12px;border:1px solid #e4e4e7;background-color:#fafafa;margin:0 0 12px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 6px;">
          <tr>
            <td valign="middle" style="font-weight:700;color:#0a0a0a;font-size:15px;line-height:1.35;">
              ${serviceName} <span style="font-weight:500;font-size:12px;color:#52525b;">(${mode})</span>
            </td>
            <td align="right" valign="middle" style="padding-left:10px;white-space:nowrap;">
              ${verifiedBadge}
            </td>
          </tr>
        </table>
        <p style="margin:0 0 4px;font-size:13.5px;font-weight:600;color:#0a0a0a;">
          ${getTicketPlaceHtml(ticket)}
        </p>
        <p style="margin:0;font-size:12.5px;color:#71717a;">
          ${dateLabel}: ${dateVal} &nbsp;&middot;&nbsp; Status: <strong style="color:#0a0a0a;">${statusLabel}</strong>
        </p>
      </div>`;
    })
    .join('');
}

function buildUnverifiedTipHtml(hasUnverifiedTicket, unverifiedPhones) {
  if (!hasUnverifiedTicket) return '';
  const phoneDisplay =
    unverifiedPhones.length === 1 && unverifiedPhones[0]
      ? `+91 ${escapeHtml(unverifiedPhones[0])}`
      : 'your WhatsApp number';

  return `<div style="padding:13px 15px;border-radius:12px;border:1px solid #fecdd3;background-color:#fff5f6;margin:16px 0 0;">
    <p style="margin:0;font-size:13px;line-height:1.55;color:#0a0a0a;">
      <strong style="color:#b91c1c;">Tip for faster replies:</strong> Verify <strong>${phoneDisplay}</strong> inside <strong>My Tickets</strong> to unlock the <strong>Verified Seller</strong> badge &mdash; verified listings build stronger trust with travelers.
    </p>
  </div>`;
}

function getHostFirstName(host) {
  const raw = String(host?.name || host?.email?.split('@')[0] || 'there').trim();
  return escapeHtml(raw.split(/\s+/)[0] || 'there');
}

function buildPreExpiryReminderPayload(host, tickets, todayIstStr) {
  const firstName = getHostFirstName(host);
  const count = tickets.length;
  const primary = tickets[0];
  const daysLeft = diffDaysFromIstToday(primary?.journey_date, todayIstStr);
  const timingWord = daysLeft === 1 ? 'tomorrow' : 'in 2 days';
  const hasUnverified = tickets.some((t) => t?.whatsapp_verified !== true);
  const unverifiedPhones = [
    ...new Set(
      tickets
        .filter((t) => t?.whatsapp_verified !== true && t?.phone)
        .map((t) => String(t.phone).trim()),
    ),
  ];

  const isVoucherOnly = tickets.every((t) => t?.mode === 'voucher');
  const subject =
    count === 1
      ? isVoucherOnly
        ? `Reminder: Your ${primary.service_name} voucher expires ${timingWord}`
        : `Reminder: Your ${String(primary.mode || 'ticket')} listing for ${formatHumanDate(primary.journey_date)} is ${timingWord}`
      : `Reminder: ${count} upcoming listings on catch your ticket`;

  const heading =
    count === 1
      ? isVoucherOnly
        ? `Your voucher expires ${timingWord}`
        : `Your listing is ${timingWord}`
      : `${count} listings expiring soon`;

  return {
    from: 'catch your ticket <noreply@catchyourticket.in>',
    reply_to: 'support@catchyourticket.in',
    to: [host.email],
    subject,
    html: buildEmailShell({
      heading,
      bodyHtml: `
        <p style="margin:0 0 14px;">Hi ${firstName},</p>
        <p style="margin:0 0 16px;">
          ${count === 1 ? 'Your active listing below is' : 'Your active listings below are'} approaching the travel or expiry date:
        </p>
        ${buildTicketCardsHtml(tickets)}
        <p style="margin:6px 0 12px;">
          <strong>Already sold or taken?</strong> Please open <strong>My Tickets</strong> and mark it as <strong>Sold</strong> (or delete it) so travelers stop messaging you unnecessarily.
        </p>
        <p style="margin:0;">
          <strong>Still available?</strong> Leave it as-is &mdash; once the date passes, your listing will <strong>expire automatically</strong> and be removed from public search.
        </p>
        ${buildUnverifiedTipHtml(hasUnverified, unverifiedPhones)}
      `,
      ctaLabel: 'Update in My Tickets',
      ctaHref: `${EMAIL_BRAND_URL}/my-tickets`,
      footerNote: buildStandardEmailFooter(
        'You received this automated reminder because your listing date is approaching.',
      ),
    }),
  };
}

function buildCheckInReminderPayload(host, tickets) {
  const firstName = getHostFirstName(host);
  const count = tickets.length;
  const primary = tickets[0];
  const hasUnverified = tickets.some((t) => t?.whatsapp_verified !== true);
  const unverifiedPhones = [
    ...new Set(
      tickets
        .filter((t) => t?.whatsapp_verified !== true && t?.phone)
        .map((t) => String(t.phone).trim()),
    ),
  ];

  const subject =
    count === 1
      ? `Still available? Quick check on your ${primary.service_name} listing`
      : `Quick check-in: Are your ${count} listings still available?`;

  const heading =
    count === 1 ? 'Is your listing still available?' : 'Are your listings still available?';

  return {
    from: 'catch your ticket <noreply@catchyourticket.in>',
    reply_to: 'support@catchyourticket.in',
    to: [host.email],
    subject,
    html: buildEmailShell({
      heading,
      bodyHtml: `
        <p style="margin:0 0 14px;">Hi ${firstName},</p>
        <p style="margin:0 0 16px;">
          Your ${count === 1 ? 'listing has' : 'listings have'} been live on <strong>catch your ticket</strong> for over 5 days. Just a quick status check:
        </p>
        ${buildTicketCardsHtml(tickets)}
        <p style="margin:6px 0 12px;">
          If ${count === 1 ? 'this listing has' : 'any of these listings have'} already been taken, please mark ${count === 1 ? 'it' : 'them'} as <strong>Sold</strong> or <strong>On Hold</strong> in <strong>My Tickets</strong> so seekers see accurate availability.
        </p>
        <p style="margin:0;">
          Still open? No action needed &mdash; it stays live until the date and expires automatically afterwards.
        </p>
        ${buildUnverifiedTipHtml(hasUnverified, unverifiedPhones)}
      `,
      ctaLabel: 'Manage in My Tickets',
      ctaHref: `${EMAIL_BRAND_URL}/my-tickets`,
      footerNote: buildStandardEmailFooter(
        'Quick mid-week availability check for active listings.',
      ),
    }),
  };
}

async function claimTicketsForReminder(ticketIds, columnField) {
  if (!ticketIds.length) return [];
  const encodedIds = ticketIds.map((id) => encodeURIComponent(id)).join(',');
  const nowIso = new Date().toISOString();
  const res = await supabaseAdminFetch(
    `tickets?id=in.(${encodedIds})&${columnField}=is.null`,
    {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ [columnField]: nowIso }),
    },
  );
  if (!res.ok || !Array.isArray(res.data)) {
    return [];
  }
  return res.data;
}

export const POST = handleSchedule(async (metadata) => {
  const { url, serviceKey } = getSupabaseAdminCreds();
  const resendApiKey = process.env.RESEND_API_KEY;
  if (!url || !serviceKey || !resendApiKey) {
    console.log('[host-reminders] Skipping: missing Supabase service or Resend env vars');
    return;
  }

  const now = new Date();
  const todayIstStr = toIstDateString(now);

  const ticketsRes = await supabaseAdminFetch(
    `tickets?select=id,host_id,mode,service_name,origin,destination,journey_date,availability,phone,whatsapp_verified,is_hidden,created_at,checkin_reminder_sent_at,expiry_reminder_sent_at&availability=in.(available,on%20hold)&is_hidden=eq.false&journey_date=gte.${todayIstStr}&order=journey_date.asc&limit=500`,
  );

  if (!ticketsRes.ok) {
    const errMsg = ticketsRes.data?.message || `HTTP ${ticketsRes.status}`;
    console.warn('[host-reminders] Ticket query skipped or failed:', errMsg);
    return;
  }

  const activeTickets = Array.isArray(ticketsRes.data) ? ticketsRes.data : [];
  if (!activeTickets.length) {
    console.log(`[host-reminders] No active tickets for ${metadata.executionId}`);
    return;
  }

  const expiryCandidates = [];
  const checkInCandidates = [];

  for (const ticket of activeTickets) {
    const daysUntilExpiry = diffDaysFromIstToday(ticket.journey_date, todayIstStr);
    const createdMs = ticket.created_at ? Date.parse(ticket.created_at) : NaN;
    const hoursSinceCreated = Number.isNaN(createdMs)
      ? 0
      : (now.getTime() - createdMs) / (60 * 60 * 1000);

    // Priority 1: Pre-expiry reminder (1 or 2 days before date, posted >= 12h ago)
    if (
      daysUntilExpiry !== null &&
      (daysUntilExpiry === 1 || daysUntilExpiry === 2) &&
      hoursSinceCreated >= 12 &&
      !ticket.expiry_reminder_sent_at
    ) {
      expiryCandidates.push(ticket);
      continue;
    }

    // Priority 2: Mid-life check-in reminder (live > 5 days / 120h, still >= 3 days until expiry)
    if (
      daysUntilExpiry !== null &&
      daysUntilExpiry >= 3 &&
      hoursSinceCreated > 120 &&
      !ticket.checkin_reminder_sent_at
    ) {
      checkInCandidates.push(ticket);
    }
  }

  const allHostIds = [
    ...new Set(
      [...expiryCandidates, ...checkInCandidates]
        .map((t) => t.host_id)
        .filter(Boolean),
    ),
  ];
  if (!allHostIds.length) {
    console.log(`[host-reminders] 0 candidates matched (${metadata.executionId})`);
    return;
  }

  const hostsRes = await supabaseAdminFetch(
    `hosts?select=id,name,email&id=in.(${allHostIds.map((id) => encodeURIComponent(id)).join(',')})`,
  );
  const hostMap = new Map();
  if (hostsRes.ok && Array.isArray(hostsRes.data)) {
    for (const host of hostsRes.data) {
      if (host?.id && host?.email) {
        hostMap.set(host.id, host);
      }
    }
  }

  const groupByHost = (rows) => {
    const grouped = new Map();
    for (const row of rows) {
      if (!row?.host_id || !hostMap.has(row.host_id)) continue;
      if (!grouped.has(row.host_id)) grouped.set(row.host_id, []);
      grouped.get(row.host_id).push(row);
    }
    return grouped;
  };

  let sentCount = 0;

  // Send consolidated Pre-Expiry Reminders (1 email per host)
  const expiryByHost = groupByHost(expiryCandidates);
  for (const [hostId, hostTickets] of expiryByHost.entries()) {
    const host = hostMap.get(hostId);
    const claimed = await claimTicketsForReminder(
      hostTickets.map((t) => t.id),
      'expiry_reminder_sent_at',
    );
    if (!claimed.length) continue;

    const payload = buildPreExpiryReminderPayload(host, hostTickets, todayIstStr);
    const sendRes = await sendEmailViaResend(resendApiKey, payload);
    if (sendRes.ok) {
      sentCount += 1;
    } else {
      console.warn('[host-reminders] Pre-expiry send failed for', host.email, sendRes.error);
    }
  }

  // Send consolidated 3-Day Check-In Reminders (skip hosts who already got an expiry email today)
  const checkInByHost = groupByHost(checkInCandidates);
  for (const [hostId, hostTickets] of checkInByHost.entries()) {
    if (expiryByHost.has(hostId)) continue;
    const host = hostMap.get(hostId);
    const claimed = await claimTicketsForReminder(
      hostTickets.map((t) => t.id),
      'checkin_reminder_sent_at',
    );
    if (!claimed.length) continue;

    const payload = buildCheckInReminderPayload(host, hostTickets);
    const sendRes = await sendEmailViaResend(resendApiKey, payload);
    if (sendRes.ok) {
      sentCount += 1;
    } else {
      console.warn('[host-reminders] Check-in send failed for', host.email, sendRes.error);
    }
  }

  console.log(
    `[host-reminders] Completed (${metadata.executionId}): sent ${sentCount} reminder email(s)`,
  );
});
