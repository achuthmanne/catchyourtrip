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
                          <td style="border-radius:999px;border:1.5px solid #e4e4e7;background-color:#ffffff;">
                            <a href="${escapeHtml(ctaHref)}" style="display:inline-block;text-decoration:none;color:#0a0a0a;">
                              <table role="presentation" cellspacing="0" cellpadding="0">
                                <tr>
                                  <td style="padding:0 12px 0 20px;font-family:'Red Hat Display',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:14px;font-weight:600;color:#0a0a0a;white-space:nowrap;">
                                    ${escapeHtml(ctaLabel)}
                                  </td>
                                  <td style="padding:6px 6px 6px 0;">
                                    <table role="presentation" cellspacing="0" cellpadding="0">
                                      <tr>
                                        <td align="center" valign="middle" width="32" height="32" style="width:32px;height:32px;border-radius:999px;background-color:#0a0a0a;color:#ffffff;font-family:Arial,sans-serif;font-size:16px;font-weight:700;line-height:32px;text-align:center;">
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
      ctaLabel: 'Manage your listing',
      ctaHref: `${EMAIL_BRAND_URL}/my-tickets`,
      footerNote: `
        Questions or spam reports? Contact
        <a href="mailto:support@catchyourticket.in" style="color:#0a0a0a;font-weight:600;text-decoration:none;">support@catchyourticket.in</a>.<br />
        <a href="${EMAIL_BRAND_URL}/privacy" style="color:#52525b;text-decoration:underline;">Privacy Policy</a>
      `,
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
