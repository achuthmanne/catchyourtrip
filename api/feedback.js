import {
  EMAIL_BRAND_URL,
  buildEmailShell,
  buildStandardEmailFooter,
  escapeHtml,
  getSupabaseAdminCreds,
  sendEmailViaResend,
  supabaseAdminFetch,
} from './_emailShared.js';

const VALID_CATEGORIES = new Set([
  'bug',
  'ui_mobile',
  'suggestion',
  'other',
]);

const CATEGORY_LABELS = {
  bug: 'Bug / Error',
  ui_mobile: 'UI / Mobile Issue',
  suggestion: 'Suggestion / Feature',
  other: 'General Feedback',
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  let body = {};
  try {
    body =
      typeof req.body === 'string'
        ? JSON.parse(req.body || '{}')
        : req.body || {};
  } catch {
    return res.status(400).json({ ok: false, error: 'Invalid request body' });
  }

  // Honeypot field for bots
  if (body.hp) {
    return res.status(200).json({ ok: true });
  }

  const rawCategory = String(body.category || 'bug').trim().toLowerCase();
  const category = VALID_CATEGORIES.has(rawCategory) ? rawCategory : 'other';
  const categoryLabel = CATEGORY_LABELS[category];

  const message = String(body.message || '').trim().slice(0, 1500);
  if (message.length < 5) {
    return res.status(400).json({
      ok: false,
      error: 'Please write at least 5 characters describing the issue or feedback.',
    });
  }

  const contact = String(body.contact || '').trim().slice(0, 140);
  const pagePath = String(body.pagePath || '/').trim().slice(0, 220);
  const screen = String(body.screen || '').trim().slice(0, 40);
  const mode = String(body.mode || '').trim().slice(0, 30);
  const viewport = String(body.viewport || '').trim().slice(0, 40);
  const userName = String(body.userName || '').trim().slice(0, 80);
  const userEmail = String(body.userEmail || '').trim().slice(0, 120);
  const userAgent = String(req.headers['user-agent'] || '').slice(0, 260);

  const safeMsgHtml = escapeHtml(message).replace(/\n/g, '<br />');
  const replyToEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)
    ? contact
    : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userEmail)
      ? userEmail
      : undefined;

  // Optional non-blocking DB log if table exists
  const { url, serviceKey } = getSupabaseAdminCreds();
  if (url && serviceKey) {
    await supabaseAdminFetch('site_feedback', {
      method: 'POST',
      body: JSON.stringify({
        category,
        message,
        contact: contact || userEmail || null,
        page_path: pagePath,
        screen: screen || null,
        mode: mode || null,
        viewport: viewport || null,
      }),
    }).catch(() => {});
  }

  const resendApiKey = process.env.RESEND_API_KEY;
  if (!resendApiKey) {
    return res.status(200).json({ ok: true, skippedEmail: true });
  }

  const emailPayload = {
    from: 'catch your ticket <alerts@catchyourticket.in>',
    ...(replyToEmail ? { reply_to: replyToEmail } : {}),
    to: ['support@catchyourticket.in'],
    subject: `[${categoryLabel}] Feedback on ${pagePath || '/'}`,
    html: buildEmailShell({
      heading: `${categoryLabel} received`,
      bodyHtml: `
        <p style="margin:0 0 14px;">
          A user submitted a <strong>${escapeHtml(categoryLabel)}</strong> report on <strong>catch your ticket</strong>:
        </p>
        <div style="padding:14px 16px;border-radius:12px;border:1px solid #e4e4e7;background-color:#fafafa;margin:0 0 16px;">
          <p style="margin:0;font-size:14.5px;line-height:1.65;color:#0a0a0a;">${safeMsgHtml}</p>
        </div>
        <div style="padding:12px 14px;border-radius:12px;border:1px solid #ececee;background-color:#ffffff;font-size:12.5px;line-height:1.65;color:#52525b;">
          <div><strong>Page:</strong> ${escapeHtml(pagePath)}${screen ? ` (${escapeHtml(screen)}${mode ? ` / ${escapeHtml(mode)}` : ''})` : ''}</div>
          ${contact ? `<div><strong>Contact:</strong> ${escapeHtml(contact)}</div>` : ''}
          ${userName || userEmail ? `<div><strong>Account:</strong> ${escapeHtml(userName || 'User')}${userEmail ? ` &lt;${escapeHtml(userEmail)}&gt;` : ''}</div>` : ''}
          ${viewport ? `<div><strong>Viewport:</strong> ${escapeHtml(viewport)}</div>` : ''}
          ${userAgent ? `<div style="word-break:break-word;"><strong>Device:</strong> ${escapeHtml(userAgent)}</div>` : ''}
        </div>
      `,
      ctaLabel: 'Open Page',
      ctaHref: `${EMAIL_BRAND_URL}${pagePath.startsWith('/') ? pagePath : '/'}`,
      footerNote: buildStandardEmailFooter('Sent from the catch your ticket feedback widget.'),
    }),
  };

  const sendRes = await sendEmailViaResend(resendApiKey, emailPayload);
  if (!sendRes.ok) {
    return res.status(502).json({
      ok: false,
      error: 'Could not send feedback right now — please email support@catchyourticket.in.',
    });
  }

  return res.status(200).json({ ok: true });
}
