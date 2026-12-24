import {
  EMAIL_BRAND_URL,
  buildEmailShell,
  buildStandardEmailFooter,
  escapeHtml,
  formatHumanDate,
  formatTicketPlaceHtml,
  getSupabaseAdminCreds,
  sendEmailViaResend,
  supabaseAdminFetch,
} from './_emailShared.js';

function buildWelcomePayload(user) {
  const meta = user?.user_metadata || {};
  const rawName = meta.full_name || meta.name || user.email.split('@')[0];
  const firstName = escapeHtml(String(rawName).trim().split(/\s+/)[0] || 'there');

  return {
    from: 'catch your ticket <noreply@catchyourticket.in>',
    reply_to: 'support@catchyourticket.in',
    to: [user.email],
    subject: 'Welcome to catch your ticket',
    html: buildEmailShell({
      heading: 'Welcome to catch your ticket',
      bodyHtml: `
        <p style="margin:0 0 14px;">Hi ${firstName},</p>
        <p style="margin:0 0 14px;">
          Welcome to <strong>catch your ticket</strong> &mdash; your account is now active and ready whenever you want to pass on an unused booking or find an available ticket.
        </p>
        <p style="margin:0 0 14px;">
          You can list and browse across <strong>Trains, Buses, Cabs, Movies, Events, Hotels, and Vouchers</strong> &mdash; all in one place.
        </p>
        <p style="margin:0;">
          We built <strong>catch your ticket</strong> to keep every exchange direct, transparent, and commission-free: hosts and seekers connect straight on WhatsApp, with clear pricing, community trust signals, and automatic expiry once a travel, event, or voucher validity date passes.
        </p>
      `,
      ctaLabel: 'Explore catch your ticket',
      ctaHref: EMAIL_BRAND_URL,
      footerNote: `
        <a href="${EMAIL_BRAND_URL}/terms" style="color:#52525b;text-decoration:underline;">Terms &amp; Conditions</a>
        &nbsp;&middot;&nbsp;
        <a href="${EMAIL_BRAND_URL}/privacy" style="color:#52525b;text-decoration:underline;">Privacy Policy</a>
        &nbsp;&middot;&nbsp;
        Support:
        <a href="mailto:support@catchyourticket.in" style="color:#0a0a0a;font-weight:600;text-decoration:none;">support@catchyourticket.in</a>
        <br />
        Data &amp; privacy requests:
        <a href="mailto:privacy@catchyourticket.in" style="color:#52525b;text-decoration:none;">privacy@catchyourticket.in</a>
      `,
    }),
  };
}

function buildUnverifiedAlertPayload(user, ticket) {
  const meta = user?.user_metadata || {};
  const rawName = meta.full_name || meta.name || user.email.split('@')[0];
  const firstName = escapeHtml(String(rawName).trim().split(/\s+/)[0] || 'there');
  const rawMode = String(ticket?.mode || 'ticket').toLowerCase();
  const mode = escapeHtml(rawMode);
  const serviceName = escapeHtml(ticket?.serviceName || 'Your listing');
  const placeHtml = formatTicketPlaceHtml(rawMode, ticket?.from, ticket?.to);
  const dateLabel = rawMode === 'voucher' ? 'Valid till' : 'Date';
  const dateVal = escapeHtml(formatHumanDate(ticket?.date));
  const itemNoun = rawMode === 'voucher' ? 'voucher' : 'listing';
  const phone = escapeHtml(
    ticket?.phone ? `+91 ${ticket.phone}` : 'your WhatsApp number',
  );

  return {
    from: 'catch your ticket <alerts@catchyourticket.in>',
    reply_to: 'support@catchyourticket.in',
    to: [user.email],
    subject: 'Verify your WhatsApp number for your live listing',
    html: buildEmailShell({
      heading: 'Verify your WhatsApp number',
      bodyHtml: `
        <p style="margin:0 0 14px;">Hi ${firstName},</p>
        <p style="margin:0 0 16px;">
          Your <strong>${mode}</strong> listing is now live on <strong>catch your ticket</strong> with <strong>${phone}</strong>, which is currently marked as <strong>unverified</strong>:
        </p>
        <div style="padding:14px 16px;border-radius:12px;border:1px solid #e4e4e7;background-color:#fafafa;margin:0 0 16px;">
          <p style="margin:0 0 5px;font-weight:700;color:#0a0a0a;">${serviceName} <span style="font-weight:500;font-size:12px;color:#52525b;">(${mode})</span></p>
          <p style="margin:0 0 4px;font-size:13.5px;font-weight:600;color:#0a0a0a;">
            ${placeHtml}
          </p>
          <p style="margin:0;font-size:12.5px;color:#71717a;">${dateLabel}: ${dateVal}</p>
        </div>
        <p style="margin:0;">
          Verify your WhatsApp number in <strong>My Tickets</strong> in one tap to display our <strong>Verified Seller</strong> badge &mdash; helping genuine seekers trust your post and reach out faster. Once your ${itemNoun} is taken, please update its status to <strong>On Hold</strong> or <strong>Sold</strong>.
        </p>
      `,
      ctaLabel: 'Verify in My Tickets',
      ctaHref: `${EMAIL_BRAND_URL}/my-tickets`,
      footerNote: buildStandardEmailFooter(
        'Sent because you published a listing with an unverified WhatsApp number.',
      ),
    }),
  };
}

const DISLIKE_REASON_LABELS = {
  wrong_details: 'Wrong ticket / details',
  high_price: 'High / unfair price',
  no_response: 'Already sold / no reply',
  scam_suspect: 'Suspected scam',
};

function summarizeDislikeReasons(voteRows = []) {
  const counts = {};
  let scamCount = 0;
  for (const row of voteRows) {
    const key = row?.reason || 'other';
    if (key === 'scam_suspect') scamCount += 1;
    const label = DISLIKE_REASON_LABELS[key] || 'Community report';
    counts[label] = (counts[label] || 0) + 1;
  }
  const summary = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([label, n]) => `${label} (${n})`)
    .join(', ');
  return { summary: summary || 'Community feedback', scamCount };
}

function buildDislikeWarningPayload(host, ticket, reasonsSummary, dislikesCount) {
  const firstName = escapeHtml(
    String(host?.name || host?.email?.split('@')[0] || 'there')
      .trim()
      .split(/\s+/)[0] || 'there',
  );
  const rawMode = String(ticket?.mode || 'ticket').toLowerCase();
  const mode = escapeHtml(rawMode);
  const serviceName = escapeHtml(ticket?.service_name || 'Your listing');
  const placeHtml = formatTicketPlaceHtml(rawMode, ticket?.origin, ticket?.destination);
  const dateLabel = rawMode === 'voucher' ? 'Valid till' : 'Date';
  const dateVal = escapeHtml(formatHumanDate(ticket?.journey_date));
  const itemNoun = rawMode === 'voucher' ? 'voucher' : 'listing';

  return {
    from: 'catch your ticket <alerts@catchyourticket.in>',
    reply_to: 'support@catchyourticket.in',
    to: [host.email],
    subject: 'Action needed: Seekers reported issues with your listing',
    html: buildEmailShell({
      heading: 'Please review your live listing',
      bodyHtml: `
        <p style="margin:0 0 14px;">Hi ${firstName},</p>
        <p style="margin:0 0 16px;">
          Your active <strong>${mode}</strong> listing on <strong>catch your ticket</strong> recently received <strong>${dislikesCount} community reports</strong> from seekers. Please take a moment to review the details below:
        </p>
        <div style="padding:14px 16px;border-radius:12px;border:1px solid #e4e4e7;background-color:#fafafa;margin:0 0 16px;">
          <p style="margin:0 0 5px;font-weight:700;color:#0a0a0a;">${serviceName} <span style="font-weight:500;font-size:12px;color:#52525b;">(${mode})</span></p>
          <p style="margin:0 0 6px;font-size:13.5px;font-weight:600;color:#0a0a0a;">
            ${placeHtml}
          </p>
          <p style="margin:0 0 8px;font-size:12.5px;color:#71717a;">${dateLabel}: ${dateVal}</p>
          <p style="margin:0;padding-top:8px;border-top:1px dashed #e4e4e7;font-size:12.5px;color:#ef233c;font-weight:600;">
            Reported reason(s): ${escapeHtml(reasonsSummary)}
          </p>
        </div>
        <p style="margin:0;">
          Please confirm that your listing details, dates, availability, and asking price are accurate. If this ${itemNoun} is already taken, kindly mark it as <strong>Sold</strong> or remove it in <strong>My Tickets</strong>. Under our Trust &amp; Safety policy, listings reaching <strong>5 net reports</strong> (or <strong>3 suspected-scam reports</strong>) are automatically hidden from search.
        </p>
      `,
      ctaLabel: 'Review in My Tickets',
      ctaHref: `${EMAIL_BRAND_URL}/my-tickets`,
      footerNote: buildStandardEmailFooter(
        'Think this report was submitted in error? Reply to this email or contact Support.',
      ),
    }),
  };
}

function buildListingHiddenPayload(host, ticket, reasonsSummary) {
  const firstName = escapeHtml(
    String(host?.name || host?.email?.split('@')[0] || 'there')
      .trim()
      .split(/\s+/)[0] || 'there',
  );
  const rawMode = String(ticket?.mode || 'ticket').toLowerCase();
  const mode = escapeHtml(rawMode);
  const serviceName = escapeHtml(ticket?.service_name || 'Your listing');
  const placeHtml = formatTicketPlaceHtml(rawMode, ticket?.origin, ticket?.destination);
  const dateLabel = rawMode === 'voucher' ? 'Valid till' : 'Date';
  const dateVal = escapeHtml(formatHumanDate(ticket?.journey_date));
  const itemNoun = rawMode === 'voucher' ? 'voucher' : 'ticket';

  return {
    from: 'catch your ticket <alerts@catchyourticket.in>',
    reply_to: 'support@catchyourticket.in',
    to: [host.email],
    subject: 'Notice: Your listing has been hidden from public search',
    html: buildEmailShell({
      heading: 'Your listing has been hidden',
      bodyHtml: `
        <p style="margin:0 0 14px;">Hi ${firstName},</p>
        <p style="margin:0 0 16px;">
          Our automated community safeguard has temporarily hidden your <strong>${mode}</strong> listing below from public search after receiving multiple reports from seekers:
        </p>
        <div style="padding:14px 16px;border-radius:12px;border:1px solid #fecdd3;background-color:#fff5f6;margin:0 0 16px;">
          <p style="margin:0 0 5px;font-weight:700;color:#0a0a0a;">${serviceName} <span style="font-weight:500;font-size:12px;color:#52525b;">(${mode})</span></p>
          <p style="margin:0 0 6px;font-size:13.5px;font-weight:600;color:#0a0a0a;">
            ${placeHtml}
          </p>
          <p style="margin:0 0 8px;font-size:12.5px;color:#52525b;">${dateLabel}: ${dateVal}</p>
          <p style="margin:0;padding-top:8px;border-top:1px dashed #fecdd3;font-size:12.5px;color:#ef233c;font-weight:600;">
            Status: Hidden from public search &middot; Reason: ${escapeHtml(reasonsSummary)}
          </p>
        </div>
        <p style="margin:0;">
          If your ${itemNoun} is genuine and you believe this action was taken in error, reply directly to this email or write to <strong>support@catchyourticket.in</strong> with your listing details so our team can review it.
        </p>
      `,
      ctaLabel: 'Open My Tickets',
      ctaHref: `${EMAIL_BRAND_URL}/my-tickets`,
      footerNote: buildStandardEmailFooter(
        'Automated Trust &amp; Safety notice from catch your ticket.',
      ),
    }),
  };
}

async function handleTicketVoteModeration(reqUser, ticketId, resendApiKey) {
  const { url, serviceKey } = getSupabaseAdminCreds();
  if (!url || !serviceKey || !ticketId) {
    return { ok: true, action: 'skipped', hidden: false };
  }

  // Confirm caller actually cast a dislike on this ticket
  const callerVote = await supabaseAdminFetch(
    `ticket_votes?select=id&ticket_id=eq.${encodeURIComponent(ticketId)}&auth_user_id=eq.${encodeURIComponent(reqUser.id)}&vote_type=eq.dislike&limit=1`,
  );
  if (
    !callerVote.ok ||
    !Array.isArray(callerVote.data) ||
    !callerVote.data[0]
  ) {
    return { ok: true, action: 'not_found', hidden: false };
  }

  const ticketRes = await supabaseAdminFetch(
    `tickets?select=id,host_id,mode,service_name,origin,destination,journey_date,dislike_alert_sent,is_hidden&id=eq.${encodeURIComponent(ticketId)}&limit=1`,
  );
  const ticket =
    ticketRes.ok && Array.isArray(ticketRes.data) ? ticketRes.data[0] : null;
  if (!ticket || ticket.is_hidden) {
    return { ok: true, action: 'already_hidden', hidden: Boolean(ticket?.is_hidden) };
  }

  const votesRes = await supabaseAdminFetch(
    `ticket_votes?select=vote_type,reason&ticket_id=eq.${encodeURIComponent(ticketId)}`,
  );
  const allVotes = Array.isArray(votesRes.data) ? votesRes.data : [];
  const likes = allVotes.filter((v) => v.vote_type === 'like').length;
  const dislikeRows = allVotes.filter((v) => v.vote_type === 'dislike');
  const dislikes = dislikeRows.length;

  // Net-score protection: if Likes >= Dislikes (e.g. 5 Likes vs 3 Dislikes), do nothing
  if (dislikes <= likes) {
    return { ok: true, action: 'net_positive', hidden: false };
  }

  const { summary, scamCount } = summarizeDislikeReasons(dislikeRows);
  const shouldHide = dislikes >= 5 || scamCount >= 3;
  const shouldWarn = dislikes >= 3 && !ticket.dislike_alert_sent;

  if (!shouldHide && !shouldWarn) {
    return { ok: true, action: 'below_threshold', hidden: false };
  }

  const hostRes = await supabaseAdminFetch(
    `hosts?select=id,name,email&id=eq.${encodeURIComponent(ticket.host_id)}&limit=1`,
  );
  const host =
    hostRes.ok && Array.isArray(hostRes.data) ? hostRes.data[0] : null;

  if (shouldHide) {
    await supabaseAdminFetch(
      `tickets?id=eq.${encodeURIComponent(ticket.id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          is_hidden: true,
          dislike_alert_sent: true,
          hidden_reason: summary,
        }),
      },
    );

    if (host?.email && resendApiKey) {
      await sendEmailViaResend(
        resendApiKey,
        buildListingHiddenPayload(host, ticket, summary),
      );
    }

    return { ok: true, action: 'hidden', hidden: true };
  }

  // Stage 1: >= 3 net dislikes -> send 1 warning alert email
  await supabaseAdminFetch(
    `tickets?id=eq.${encodeURIComponent(ticket.id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ dislike_alert_sent: true }),
    },
  );

  if (host?.email && resendApiKey) {
    await sendEmailViaResend(
      resendApiKey,
      buildDislikeWarningPayload(host, ticket, summary, dislikes),
    );
  }

  return { ok: true, action: 'warned', hidden: false };
}

async function verifySupabaseUser(accessToken) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !supabaseAnonKey || !accessToken) {
    return null;
  }

  const response = await fetch(`${supabaseUrl}/auth/v1/user`, {
    method: 'GET',
    headers: {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) return null;
  const user = await response.json();
  return user?.email ? user : null;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const resendApiKey = process.env.RESEND_API_KEY;
  if (!resendApiKey) {
    return res.status(200).json({
      ok: false,
      skipped: true,
      error: 'RESEND_API_KEY not configured yet',
    });
  }

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : '';
  const user = await verifySupabaseUser(token);
  if (!user) {
    return res.status(401).json({ ok: false, error: 'Unauthorized' });
  }

  const body =
    typeof req.body === 'string'
      ? JSON.parse(req.body || '{}')
      : req.body || {};
  const emailType = body.type;

  if (emailType === 'ticket_vote_moderation') {
    const modResult = await handleTicketVoteModeration(
      user,
      body.ticketId,
      resendApiKey,
    );
    return res.status(200).json(modResult);
  }

  let emailPayload;
  if (emailType === 'welcome') {
    emailPayload = buildWelcomePayload(user);
  } else if (emailType === 'unverified_whatsapp_alert') {
    emailPayload = buildUnverifiedAlertPayload(user, body.ticket);
  } else {
    return res.status(400).json({ ok: false, error: 'Unsupported email type' });
  }

  const resendRes = await sendEmailViaResend(resendApiKey, emailPayload);
  if (!resendRes.ok) {
    return res.status(502).json({
      ok: false,
      error: resendRes.error || 'Failed to send email via Resend',
    });
  }

  return res.status(200).json({ ok: true, id: resendRes.id || null });
}
