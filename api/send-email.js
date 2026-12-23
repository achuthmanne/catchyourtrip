const EMAIL_BRAND_URL = 'https://catchyourticket.in';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildBrandLogoHtml() {
  return `<span style="display:inline-block;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:25px;font-weight:600;letter-spacing:-0.035em;color:#0a0a0a;line-height:1.25;">catch&nbsp;<span style="display:inline-block;font-family:'Satisfy','Brush Script MT',cursive;font-weight:400;font-size:30px;letter-spacing:0;color:#ef233c;padding:0 2px;">your</span>&nbsp;ticket</span>`;
}

function buildEmailShell({ heading, bodyHtml, ctaLabel, ctaHref, footerNote }) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(heading)}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600&family=Red+Hat+Display:wght@400;500;600;700&family=Satisfy&display=swap" rel="stylesheet" />
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600&family=Red+Hat+Display:wght@400;500;600;700&family=Satisfy&display=swap');
    </style>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f4f5;font-family:'Red Hat Display',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0a0a0a;-webkit-font-smoothing:antialiased;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:36px 16px;background-color:#f4f4f5;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;background-color:#ffffff;border:1.5px solid #e4e4e7;border-radius:20px;overflow:hidden;">
            <tr>
              <td align="center" style="padding:26px 32px 20px;border-bottom:1px solid #f4f4f5;background-color:#ffffff;text-align:center;">
                <a href="${EMAIL_BRAND_URL}" style="display:inline-block;text-decoration:none;color:#0a0a0a;">
                  ${buildBrandLogoHtml()}
                </a>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 32px 32px;background-color:#ffffff;">
                <h1 style="margin:0 0 16px;font-family:'Red Hat Display',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:22px;line-height:1.3;font-weight:700;letter-spacing:-0.025em;color:#0a0a0a;">
                  ${escapeHtml(heading)}
                </h1>
                <div style="font-family:'Red Hat Display',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:15px;line-height:1.7;color:#27272a;">
                  ${bodyHtml}
                </div>
                ${
                      ctaLabel && ctaHref
                    ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin-top:26px;">
                        <tr>
                          <td style="border-radius:999px;border:1.5px solid #0a0a0a;background-color:#ffffff;">
                            <a href="${escapeHtml(ctaHref)}" style="display:block;text-decoration:none;color:#0a0a0a;">
                              <table role="presentation" cellspacing="0" cellpadding="0">
                                <tr>
                                  <td valign="middle" height="42" style="height:42px;padding:0 12px 0 20px;vertical-align:middle;font-family:'Red Hat Display',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:14px;font-weight:700;line-height:1;color:#0a0a0a;white-space:nowrap;letter-spacing:-0.01em;">
                                    ${escapeHtml(ctaLabel)}
                                  </td>
                                  <td valign="middle" style="padding:5px 5px 5px 0;vertical-align:middle;">
                                    <table role="presentation" cellspacing="0" cellpadding="0">
                                      <tr>
                                        <td align="center" valign="middle" width="32" height="32" style="width:32px;height:32px;border-radius:999px;background-color:#0a0a0a;color:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:700;line-height:1;vertical-align:middle;text-align:center;padding:0 0 2px 0;">
                                          &#8594;
                                        </td>
                                      </tr>
                                    </table>
                                  </td>
                                </tr>
                              </table>
                            </a>
                          </td>
                        </tr>
                      </table>`
                    : ''
                }
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px 24px;background-color:#fafafa;border-top:1px solid #f4f4f5;font-family:'Red Hat Display',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:12.5px;line-height:1.65;color:#71717a;">
                ${footerNote}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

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
          Once WhatsApp OTP verification rolls out, verifying your number will display a <strong>Verified Seller</strong> badge so travelers can trust your listing right away. Remember to mark your ticket as <strong>On Hold</strong> or <strong>Sold</strong> once taken.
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

function getSupabaseAdminCreds() {
  const url =
    process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    '';
  return { url, serviceKey };
}

async function supabaseAdminFetch(path, options = {}) {
  const { url, serviceKey } = getSupabaseAdminCreds();
  if (!url || !serviceKey) return { ok: false, data: null };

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
  return { ok: res.ok, data };
}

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
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(buildListingHiddenPayload(host, ticket, summary)),
      });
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
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(
        buildDislikeWarningPayload(host, ticket, summary, dislikes),
      ),
    });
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

  const resendRes = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(emailPayload),
  });

  const resendJson = await resendRes.json().catch(() => ({}));
  if (!resendRes.ok) {
    return res.status(502).json({
      ok: false,
      error: resendJson?.message || 'Failed to send email via Resend',
    });
  }

  return res.status(200).json({ ok: true, id: resendJson?.id || null });
}
