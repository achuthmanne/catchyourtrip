const EMAIL_BRAND_URL = 'https://catchyourticket.in';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildEmailShell({ eyebrow, heading, bodyHtml, ctaLabel, ctaHref }) {
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0a0a0a;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:18px;overflow:hidden;">
            <tr>
              <td style="padding:28px 30px 20px;border-bottom:1px solid #f4f4f5;">
                <span style="font-size:20px;font-weight:700;letter-spacing:-0.03em;color:#0a0a0a;">
                  catch <span style="color:#ef233c;font-style:italic;">your</span> ticket
                </span>
              </td>
            </tr>
            <tr>
              <td style="padding:26px 30px 28px;">
                <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#ef233c;">
                  ${escapeHtml(eyebrow)}
                </p>
                <h1 style="margin:0 0 14px;font-size:22px;line-height:1.3;font-weight:700;color:#0a0a0a;">
                  ${escapeHtml(heading)}
                </h1>
                <div style="font-size:15px;line-height:1.65;color:#27272a;">
                  ${bodyHtml}
                </div>
                ${
                  ctaLabel && ctaHref
                    ? `<div style="margin-top:24px;">
                        <a href="${escapeHtml(ctaHref)}" style="display:inline-block;padding:12px 22px;border-radius:999px;background-color:#0a0a0a;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;">
                          ${escapeHtml(ctaLabel)}
                        </a>
                      </div>`
                    : ''
                }
              </td>
            </tr>
            <tr>
              <td style="padding:18px 30px;background-color:#fafafa;border-top:1px solid #f4f4f5;font-size:12px;line-height:1.5;color:#71717a;">
                Need help or want to report spam? Reply to
                <a href="mailto:support@catchyourticket.in" style="color:#0a0a0a;font-weight:600;text-decoration:none;">support@catchyourticket.in</a>
                ·
                <a href="${EMAIL_BRAND_URL}/privacy" style="color:#0a0a0a;text-decoration:underline;">Privacy Policy</a>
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
    from: 'catch your ticket <welcome@catchyourticket.in>',
    reply_to: 'support@catchyourticket.in',
    to: [user.email],
    subject: 'Welcome to catch your ticket — your host account is ready',
    html: buildEmailShell({
      eyebrow: 'Welcome Aboard',
      heading: `Hi ${firstName}, your host pass is live`,
      bodyHtml: `
        <p style="margin:0 0 12px;">
          Thanks for joining <strong>catch your ticket</strong> — the direct peer-to-peer platform for transferring spare train, bus, cab, movie, event, and hotel tickets without middlemen.
        </p>
        <ul style="margin:0 0 14px;padding-left:18px;">
          <li style="margin-bottom:6px;">Manage your listings anytime from <strong>My Tickets</strong> (Available, On Hold, Sold, or Delete).</li>
          <li style="margin-bottom:6px;">Keep train fares fair: selling price cannot exceed the original ticket price.</li>
          <li>Verify your WhatsApp number once available to unlock the <strong>Verified Seller</strong> badge.</li>
        </ul>
      `,
      ctaLabel: 'Manage your tickets',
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
  const phone = escapeHtml(ticket?.phone ? `+91 ${ticket.phone}` : 'your WhatsApp number');

  return {
    from: 'catch your ticket alerts <alerts@catchyourticket.in>',
    reply_to: 'support@catchyourticket.in',
    to: [user.email],
    subject: 'Seller Alert: verify your WhatsApp number for Verified Seller badge',
    html: buildEmailShell({
      eyebrow: 'Seller Trust Alert',
      heading: `Hi ${firstName}, your ${mode} listing is live without a verified number`,
      bodyHtml: `
        <p style="margin:0 0 12px;">
          Your listing was published on <strong>catch your ticket</strong> with an unverified WhatsApp contact number (<strong>${phone}</strong>):
        </p>
        <div style="padding:14px 16px;border-radius:12px;border:1px solid #e4e4e7;background-color:#fafafa;margin:0 0 14px;">
          <p style="margin:0 0 4px;font-weight:700;color:#0a0a0a;">${serviceName}</p>
          <p style="margin:0;font-size:13px;color:#52525b;">${fromCity} &rarr; ${toCity} · Date: ${date}</p>
        </div>
        <p style="margin:0 0 10px;">
          Seekers trust verified listings significantly faster. Once WhatsApp OTP verification rolls out, verifying <strong>${phone}</strong> will automatically display the <strong>Verified Seller</strong> badge on your cards.
        </p>
        <p style="margin:0;font-size:13px;color:#52525b;">
          If your ticket gets taken, open <strong>My Tickets</strong> and switch status to <strong>On Hold</strong> or <strong>Sold</strong> to stop incoming WhatsApp messages.
        </p>
      `,
      ctaLabel: 'View My Tickets',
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
