export const EMAIL_BRAND_URL = 'https://catchyourticket.in';

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildBrandLogoHtml() {
  return `<span style="display:inline-block;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:25px;font-weight:600;letter-spacing:-0.035em;color:#0a0a0a;line-height:1.25;">catch&nbsp;<span style="display:inline-block;font-family:'Satisfy','Brush Script MT',cursive;font-weight:400;font-size:30px;letter-spacing:0;color:#ef233c;padding:0 2px;">your</span>&nbsp;ticket</span>`;
}

export function buildEmailShell({ heading, bodyHtml, ctaLabel, ctaHref, footerNote }) {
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
                            <table role="presentation" cellspacing="0" cellpadding="0">
                              <tr>
                                <td valign="middle" height="42" style="height:42px;padding:0 12px 0 20px;vertical-align:middle;font-family:'Red Hat Display',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:14px;font-weight:700;line-height:1;color:#0a0a0a;white-space:nowrap;letter-spacing:-0.01em;">
                                  <a href="${escapeHtml(ctaHref)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;line-height:42px;text-decoration:none;color:#0a0a0a;">${escapeHtml(ctaLabel)}</a>
                                </td>
                                <td valign="middle" style="padding:5px 5px 5px 0;vertical-align:middle;">
                                  <a href="${escapeHtml(ctaHref)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;width:32px;height:32px;line-height:30px;border-radius:999px;background-color:#0a0a0a;color:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:700;text-align:center;text-decoration:none;">&#8594;</a>
                                </td>
                              </tr>
                            </table>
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

export function getSupabaseAdminCreds() {
  const url =
    process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    '';
  return { url, serviceKey };
}

export async function supabaseAdminFetch(path, options = {}) {
  const { url, serviceKey } = getSupabaseAdminCreds();
  if (!url || !serviceKey) {
    return { ok: false, status: 0, data: null };
  }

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
  return { ok: res.ok, status: res.status, data };
}

export async function sendEmailViaResend(resendApiKey, payload) {
  if (!resendApiKey || !payload?.to?.length) {
    return { ok: false, status: 0, error: 'Missing API key or recipient' };
  }

  const resendRes = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const resendJson = await resendRes.json().catch(() => ({}));
  return {
    ok: resendRes.ok,
    status: resendRes.status,
    id: resendJson?.id || null,
    error: resendJson?.message || null,
  };
}

export function buildStandardEmailFooter(extraPrefix = '') {
  return `
    ${extraPrefix ? `${extraPrefix}<br />` : ''}
    <a href="${EMAIL_BRAND_URL}/terms" style="color:#52525b;text-decoration:underline;">Terms &amp; Conditions</a>
    &nbsp;&middot;&nbsp;
    <a href="${EMAIL_BRAND_URL}/privacy" style="color:#52525b;text-decoration:underline;">Privacy Policy</a>
    &nbsp;&middot;&nbsp;
    Support:
    <a href="mailto:support@catchyourticket.in" style="color:#0a0a0a;font-weight:600;text-decoration:none;">support@catchyourticket.in</a>
  `;
}

export function formatHumanDate(dateStr) {
  if (!dateStr) return '—';
  const clean = String(dateStr).trim();
  const isoCandidate = /^\d{4}-\d{2}-\d{2}$/.test(clean)
    ? `${clean}T00:00:00Z`
    : clean;
  const parsed = new Date(isoCandidate);
  if (Number.isNaN(parsed.getTime())) return clean;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatTicketPlaceHtml(mode, origin, destination) {
  const cleanMode = String(mode || '').toLowerCase();
  const fromVal = escapeHtml(origin || '—');
  const toVal = escapeHtml(destination || '—');
  if (cleanMode === 'train' || cleanMode === 'bus' || cleanMode === 'cab') {
    return `${fromVal}<span style="display:inline-block;padding:0 7px;font-family:Arial,sans-serif;font-weight:700;color:#ef233c;">&#8594;</span>${toVal}`;
  }
  if (cleanMode === 'voucher') {
    return `${fromVal} &middot; ${toVal}`;
  }
  return `${toVal} &middot; ${fromVal}`;
}
