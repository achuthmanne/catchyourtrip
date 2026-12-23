export const SITE_ORIGIN = 'https://catchyourticket.in';

export function slugifyText(value, maxLen = 64) {
  return String(value || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLen)
    .replace(/-+$/g, '');
}

export function buildTicketSlug(ticket) {
  const id = String(ticket?.id || '').trim();
  const mode = String(ticket?.mode || 'ticket').trim().toLowerCase();
  const from = ticket?.from || ticket?.origin || '';
  const to = ticket?.to || ticket?.destination || '';
  const service = ticket?.serviceName || ticket?.service_name || '';
  const date = ticket?.date || ticket?.journey_date || '';

  const slugParts = [mode, from, to ? `to-${to}` : '', service, date]
    .map((part) => slugifyText(part, 32))
    .filter(Boolean);

  const cleanBody = slugParts.join('-').slice(0, 84).replace(/-+$/g, '') || mode;
  return id ? `${cleanBody}--${id}` : cleanBody;
}

export function buildTicketPath(ticket) {
  if (!ticket?.id) return '/seeker';
  return `/ticket/${buildTicketSlug(ticket)}`;
}

export function buildTicketAbsoluteUrl(ticket) {
  return `${SITE_ORIGIN}${buildTicketPath(ticket)}`;
}

export function buildShortTicketUrl(ticket) {
  const id = String(ticket?.id || '').trim();
  return id ? `${SITE_ORIGIN}/ticket/${id}` : `${SITE_ORIGIN}/seeker`;
}

export function extractTicketIdFromSlug(slugOrId) {
  const raw = String(slugOrId || '').trim();
  if (!raw) return '';

  const splitIdx = raw.lastIndexOf('--');
  if (splitIdx !== -1 && splitIdx + 2 < raw.length) {
    return raw.slice(splitIdx + 2).trim();
  }

  const uuidMatch = raw.match(
    /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i,
  );
  if (uuidMatch) {
    return uuidMatch[1];
  }

  return raw;
}

export function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
