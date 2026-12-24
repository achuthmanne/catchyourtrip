import {
  EMAIL_BRAND_URL,
  buildEmailShell,
  escapeHtml,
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
          Thank you for creating your account with <strong>catch your ticket</strong>. Your profile is now active and ready whenever you need to find an available ticket or transfer a spare booking directly with fellow travelers.
        </p>
        <p style="margin:0;">
          We built this platform to keep every exchange simple, fair, and direct — across Trains, Buses, Cabs, Movies, Events, and Hotels, with transparent pricing and automatic expiry after travel dates.
        </p>
      `,
      ctaLabel: 'Explore catch your ticket',
      ctaHref: EMAIL_BRAND_URL,
      footerNote: `
        Need help or want to report a listing? Write to
        <a href="mailto:support@catchyourticket.in" style="color:#0a0a0a;font-weight:600;text-decoration:none;">support@catchyourticket.in</a>.<br />
        <a href="${EMAIL_BRAND_URL}/privacy" style="color:#52525b;text-decoration:underline;">Privacy Policy</a>
        &nbsp;&middot;&nbsp;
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
  const mode = escapeHtml(String(ticket?.mode || 'ticket').toLowerCase());
  const serviceName = escapeHtml(ticket?.serviceName || 'Your listing');
  const fromCity = escapeHtml(ticket?.from || '—');
  const toCity = escapeHtml(ticket?.to || '—');
  const date = escapeHtml(ticket?.date || '—');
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
          Your ${mode} listing is now live with <strong>${phone}</strong>, which is not verified yet:
        </p>
        <div style="padding:14px 16px;border-radius:12px;border:1px solid #e4e4e7;background-color:#fafafa;margin:0 0 16px;">
          <p style="margin:0 0 5px;font-weight:700;color:#0a0a0a;">${serviceName}</p>
          <p style="margin:0 0 3px;font-size:13.5px;font-weight:600;color:#0a0a0a;">
            ${fromCity}<span style="display:inline-block;padding:0 7px;font-family:Arial,sans-serif;font-weight:700;color:#ef233c;">&#8594;</span>${toCity}
          </p>
          <p style="margin:0;font-size:12.5px;color:#71717a;">Date: ${date}</p>
        </div>
        <p style="margin:0;">
          Verify your WhatsApp number inside <strong>My Tickets</strong> to display a <strong>Verified Seller</strong> badge so travelers can trust your listing right away. Remember to mark your listing as <strong>On Hold</strong> or <strong>Sold</strong> once taken.
        </p>
      `,
      ctaLabel: 'Review in My Tickets',
      ctaHref: `${EMAIL_BRAND_URL}/my-tickets`,
      footerNote: `
        Questions or spam reports? Contact
        <a href="mailto:support@catchyourticket.in" style="color:#0a0a0a;font-weight:600;text-decoration:none;">support@catchyourticket.in</a>.<br />
        <a href="${EMAIL_BRAND_URL}/privacy" style="color:#52525b;text-decoration:underline;">Privacy Policy</a>
      `,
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
  const mode = escapeHtml(String(ticket?.mode || 'ticket').toLowerCase());
  const serviceName = escapeHtml(ticket?.service_name || 'Your listing');
  const fromCity = escapeHtml(ticket?.origin || '—');
  const toCity = escapeHtml(ticket?.destination || '—');
  const date = escapeHtml(ticket?.journey_date || '—');

  return {
    from: 'catch your ticket <alerts@catchyourticket.in>',
    reply_to: 'support@catchyourticket.in',
    to: [host.email],
    subject: 'Action needed: Seekers flagged your ticket listing',
    html: buildEmailShell({
      heading: 'Review your ticket listing',
      bodyHtml: `
        <p style="margin:0 0 14px;">Hi ${firstName},</p>
        <p style="margin:0 0 16px;">
          ${dislikesCount} travelers recently flagged your live ${mode} listing on <strong>catch your ticket</strong>. Please take a moment to review it:
        </p>
        <div style="padding:14px 16px;border-radius:12px;border:1px solid #e4e4e7;background-color:#fafafa;margin:0 0 16px;">
          <p style="margin:0 0 5px;font-weight:700;color:#0a0a0a;">${serviceName}</p>
          <p style="margin:0 0 6px;font-size:13.5px;font-weight:600;color:#0a0a0a;">
            ${fromCity}<span style="display:inline-block;padding:0 7px;font-family:Arial,sans-serif;font-weight:700;color:#ef233c;">&#8594;</span>${toCity}
          </p>
          <p style="margin:0 0 8px;font-size:12.5px;color:#71717a;">Date: ${date}</p>
          <p style="margin:0;padding-top:8px;border-top:1px dashed #e4e4e7;font-size:12.5px;color:#ef233c;font-weight:600;">
            Reported issues: ${escapeHtml(reasonsSummary)}
          </p>
        </div>
        <p style="margin:0;">
          Please check that your route, fare, and seat details are accurate. If your ticket has already been taken, mark it as <strong>Sold</strong> or delete it in My Tickets. Listings reaching 5 net reports (or 3 scam reports) are automatically hidden from search to protect travelers.
        </p>
      `,
      ctaLabel: 'Review in My Tickets',
      ctaHref: `${EMAIL_BRAND_URL}/my-tickets`,
      footerNote: `
        Think this was flagged by mistake? Contact
        <a href="mailto:support@catchyourticket.in" style="color:#0a0a0a;font-weight:600;text-decoration:none;">support@catchyourticket.in</a>.<br />
        <a href="${EMAIL_BRAND_URL}/privacy" style="color:#52525b;text-decoration:underline;">Privacy Policy</a>
      `,
    }),
  };
}

function buildListingHiddenPayload(host, ticket, reasonsSummary) {
  const firstName = escapeHtml(
    String(host?.name || host?.email?.split('@')[0] || 'there')
      .trim()
      .split(/\s+/)[0] || 'there',
  );
  const serviceName = escapeHtml(ticket?.service_name || 'Your listing');
  const fromCity = escapeHtml(ticket?.origin || '—');
  const toCity = escapeHtml(ticket?.destination || '—');
  const date = escapeHtml(ticket?.journey_date || '—');

  return {
    from: 'catch your ticket <alerts@catchyourticket.in>',
    reply_to: 'support@catchyourticket.in',
    to: [host.email],
    subject: 'Your ticket listing has been hidden from search',
    html: buildEmailShell({
      heading: 'Your listing has been hidden',
      bodyHtml: `
        <p style="margin:0 0 14px;">Hi ${firstName},</p>
        <p style="margin:0 0 16px;">
          Your listing below has been automatically hidden from public search after receiving multiple community reports:
        </p>
        <div style="padding:14px 16px;border-radius:12px;border:1px solid #fecdd3;background-color:#fff5f6;margin:0 0 16px;">
          <p style="margin:0 0 5px;font-weight:700;color:#0a0a0a;">${serviceName}</p>
          <p style="margin:0 0 6px;font-size:13.5px;font-weight:600;color:#0a0a0a;">
            ${fromCity}<span style="display:inline-block;padding:0 7px;font-family:Arial,sans-serif;font-weight:700;color:#ef233c;">&#8594;</span>${toCity}
          </p>
          <p style="margin:0 0 8px;font-size:12.5px;color:#52525b;">Date: ${date}</p>
          <p style="margin:0;padding-top:8px;border-top:1px dashed #fecdd3;font-size:12.5px;color:#ef233c;font-weight:600;">
            Status: Hidden from seekers · Reason: ${escapeHtml(reasonsSummary)}
          </p>
        </div>
        <p style="margin:0;">
          If this ticket is genuine and you believe these reports were sent in error, reply to this email or write to <strong>support@catchyourticket.in</strong> with your ticket details for review.
        </p>
      `,
      ctaLabel: 'Open My Tickets',
      ctaHref: `${EMAIL_BRAND_URL}/my-tickets`,
      footerNote: `
        Need help or want to appeal? Write to
        <a href="mailto:support@catchyourticket.in" style="color:#0a0a0a;font-weight:600;text-decoration:none;">support@catchyourticket.in</a>.<br />
        <a href="${EMAIL_BRAND_URL}/privacy" style="color:#52525b;text-decoration:underline;">Privacy Policy</a>
      `,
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
