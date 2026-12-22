const EMAIL_BRAND_URL = 'https://catchyourticket.in';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildEmailShell({
  bannerBadge,
  bannerTitle,
  bannerSubtitle,
  accentColor = '#ef233c',
  bodyHtml,
  ctaLabel,
  ctaHref,
}) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(bannerTitle)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f4f5;font-family:'Red Hat Display',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0a0a0a;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 14px;background-color:#f4f4f5;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:20px;overflow:hidden;">
            <tr>
              <td style="background-color:#0a0a0a;background-image:linear-gradient(135deg,#0a0a0a 0%,#18181b 70%,#2a0b12 100%);padding:30px 32px 28px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td>
                      <span style="font-size:22px;font-weight:700;letter-spacing:-0.03em;color:#ffffff;">
                        catch <span style="color:#ef233c;font-style:italic;font-family:Georgia,serif;">your</span> ticket
                      </span>
                    </td>
                    <td align="right">
                      <span style="display:inline-block;padding:5px 11px;border-radius:999px;background-color:${escapeHtml(accentColor)};color:#ffffff;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">
                        ${escapeHtml(bannerBadge)}
                      </span>
                    </td>
                  </tr>
                </table>
                <h1 style="margin:22px 0 8px;font-size:24px;line-height:1.25;font-weight:700;letter-spacing:-0.02em;color:#ffffff;">
                  ${escapeHtml(bannerTitle)}
                </h1>
                <p style="margin:0;font-size:14px;line-height:1.55;color:#d4d4d8;">
                  ${escapeHtml(bannerSubtitle)}
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 32px 30px;">
                <div style="font-size:15px;line-height:1.65;color:#27272a;">
                  ${bodyHtml}
                </div>
                ${
                  ctaLabel && ctaHref
                    ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin-top:24px;">
                        <tr>
                          <td style="border-radius:999px;background-color:#ef233c;">
                            <a href="${escapeHtml(ctaHref)}" style="display:inline-block;padding:13px 26px;border-radius:999px;background-color:#ef233c;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;letter-spacing:0.01em;">
                              ${escapeHtml(ctaLabel)} &rarr;
                            </a>
                          </td>
                        </tr>
                      </table>`
                    : ''
                }
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px;background-color:#fafafa;border-top:1px solid #e4e4e7;font-size:12px;line-height:1.6;color:#71717a;">
                Need help or want to report suspicious activity? Write to
                <a href="mailto:support@catchyourticket.in" style="color:#0a0a0a;font-weight:600;text-decoration:none;">support@catchyourticket.in</a>
                <br />
                <a href="${EMAIL_BRAND_URL}" style="color:#0a0a0a;text-decoration:underline;">catchyourticket.in</a>
                &nbsp;&middot;&nbsp;
                <a href="${EMAIL_BRAND_URL}/privacy" style="color:#0a0a0a;text-decoration:underline;">Privacy Policy</a>
                &nbsp;&middot;&nbsp;
                <a href="mailto:privacy@catchyourticket.in" style="color:#0a0a0a;text-decoration:underline;">privacy@catchyourticket.in</a>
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
    subject: 'Welcome to catch your ticket — your host pass is ready',
    html: buildEmailShell({
      bannerBadge: 'Host Pass Active',
      bannerTitle: `Welcome aboard, ${firstName}!`,
      bannerSubtitle:
        'Your account is verified and ready to list & manage spare tickets with zero middlemen.',
      accentColor: '#ef233c',
      bodyHtml: `
        <p style="margin:0 0 18px;">
          Thanks for joining <strong>catch your ticket</strong> — India's direct peer-to-peer platform for transferring spare <strong>Trains, Buses, Cabs, Movies, Events &amp; Hotels</strong> directly via WhatsApp.
        </p>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 18px;">
          <tr>
            <td style="padding:14px 16px;border:1px solid #e4e4e7;border-radius:14px;background-color:#fafafa;">
              <p style="margin:0 0 4px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#ef233c;">01 &middot; Instant Control</p>
              <p style="margin:0;font-size:14px;color:#27272a;">Switch any ticket to <strong>On Hold</strong>, <strong>Sold</strong>, or <strong>Delete</strong> anytime from <em>My Tickets</em>.</p>
            </td>
          </tr>
          <tr><td style="height:10px;"></td></tr>
          <tr>
            <td style="padding:14px 16px;border:1px solid #e4e4e7;border-radius:14px;background-color:#fafafa;">
              <p style="margin:0 0 4px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#ef233c;">02 &middot; Fair &amp; Legal Transfers</p>
              <p style="margin:0;font-size:14px;color:#27272a;">Train listings are capped at max 3 tickets with fair-price limits, and past travel dates expire automatically.</p>
            </td>
          </tr>
          <tr><td style="height:10px;"></td></tr>
          <tr>
            <td style="padding:14px 16px;border:1px solid #e4e4e7;border-radius:14px;background-color:#fafafa;">
              <p style="margin:0 0 4px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#ef233c;">03 &middot; Verified Seller Trust</p>
              <p style="margin:0;font-size:14px;color:#27272a;">Verify your WhatsApp number once OTP verification goes live to display the <strong>Verified Seller</strong> badge on your cards.</p>
            </td>
          </tr>
        </table>
      `,
      ctaLabel: 'Host or Manage Tickets',
      ctaHref: EMAIL_BRAND_URL,
    }),
  };
}

function buildUnverifiedAlertPayload(user, ticket) {
  const meta = user?.user_metadata || {};
  const rawName = meta.full_name || meta.name || user.email.split('@')[0];
  const firstName = escapeHtml(String(rawName).trim().split(/\s+/)[0] || 'there');
  const mode = escapeHtml(String(ticket?.mode || 'ticket').toUpperCase());
  const serviceName = escapeHtml(ticket?.serviceName || 'Your listing');
  const fromCity = escapeHtml(ticket?.from || '—');
  const toCity = escapeHtml(ticket?.to || '—');
  const date = escapeHtml(ticket?.date || '—');
  const phone = escapeHtml(
    ticket?.phone ? `+91 ${ticket.phone}` : 'your WhatsApp number',
  );

  return {
    from: 'catch your ticket alerts <alerts@catchyourticket.in>',
    reply_to: 'support@catchyourticket.in',
    to: [user.email],
    subject: 'Seller Alert: verify your WhatsApp number for Verified Seller badge',
    html: buildEmailShell({
      bannerBadge: 'Trust Alert',
      bannerTitle: `Your ${mode} listing is live — verify your number soon`,
      bannerSubtitle: `Published with unverified WhatsApp contact ${phone}.`,
      accentColor: '#ef233c',
      bodyHtml: `
        <p style="margin:0 0 14px;">
          Hi <strong>${firstName}</strong>, your ticket is now visible to seekers on <strong>catch your ticket</strong>:
        </p>
        <div style="padding:16px 18px;border-radius:14px;border:1.5px solid #e4e4e7;background-color:#fafafa;margin:0 0 16px;">
          <p style="margin:0 0 6px;font-size:16px;font-weight:700;color:#0a0a0a;">${serviceName}</p>
          <p style="margin:0 0 4px;font-size:14px;color:#27272a;">${fromCity} &rarr; ${toCity}</p>
          <p style="margin:0;font-size:13px;color:#71717a;">Date: ${date} &middot; WhatsApp: ${phone}</p>
        </div>
        <p style="margin:0 0 12px;">
          Seekers respond much faster to listings carrying a <strong>Verified Seller</strong> badge. Once WhatsApp OTP verification rolls out, verifying <strong>${phone}</strong> will automatically upgrade your profile trust badge.
        </p>
        <p style="margin:0;font-size:13px;color:#52525b;">
          Once your ticket is transferred, please mark it <strong>On Hold</strong> or <strong>Sold</strong> in <em>My Tickets</em> so you stop receiving calls.
        </p>
      `,
      ctaLabel: 'Open My Tickets',
      ctaHref: EMAIL_BRAND_URL,
    }),
  };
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
