import {
  formatTicketCount,
  getFarePerSuffix,
  getTicketPricing,
  getUnitLabel,
  getWhatsAppSeatLabel,
  showsSeatClass,
  showsTicketCount,
  showsTimeField,
} from './pricing';
import { getRouteCardLabels, isSwappableRouteMode } from './routeMatcher';
import { formatDisplayTime } from './timeFormat';
import {
  buildShortTicketUrl,
  buildTicketAbsoluteUrl,
} from './ticketSlug';

export function formatDisplayDate(dateStr) {
  if (!dateStr) return '—';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getSeatPrefFieldLabel(mode) {
  return mode === 'hotel' ? 'guest allowed for' : 'seat allowed for';
}

export function formatSeatPrefBadge(pref, mode = 'bus') {
  const noun = mode === 'hotel' ? 'guests' : 'seat';
  if (pref === 'female') return `female ${noun} only`;
  if (pref === 'male') return `male ${noun} only`;
  return '';
}

export function buildSeekerWhatsAppHref(ticket) {
  const seatPrefBadge = formatSeatPrefBadge(ticket.seatPreference, ticket.mode);
  const pricing = getTicketPricing(ticket);
  const unitLabel = getUnitLabel(ticket.mode);
  const hasQty = showsTicketCount(ticket.mode);
  const fareSuffix = getFarePerSuffix(ticket.mode);
  const routeLabels = getRouteCardLabels(ticket.mode);
  const fromCap = routeLabels.waFrom;
  const toCap = routeLabels.waTo;
  const dateLine = `${ticket.mode === 'voucher' ? 'Valid till' : 'Date'}: ${formatDisplayDate(ticket.date)}${
    showsTimeField(ticket.mode) && ticket.departureTime
      ? ` · ${formatDisplayTime(ticket.departureTime)}`
      : ''
  }`;
  const qtyText = formatTicketCount(pricing.ticketCount, ticket.mode);
  const seatPart =
    showsSeatClass(ticket.mode) && ticket.seatClass
      ? `${getWhatsAppSeatLabel(ticket.mode)}: ${ticket.seatClass}${
          hasQty ? ` · ${qtyText}` : ''
        }`
      : hasQty
        ? `Available: ${qtyText}`
        : null;
  const text = [
    `Hi ${ticket.hostName || 'there'},`,
    '',
    `I saw your *${ticket.mode} ${unitLabel}* on *catch your ticket*:`,
    `*${ticket.serviceName}*`,
    ticket.boardingPoint
      ? `${fromCap}: ${ticket.from} (Boarding: ${ticket.boardingPoint})`
      : `${fromCap}: ${ticket.from}`,
    ticket.droppingPoint
      ? `${toCap}: ${ticket.to} (Dropping: ${ticket.droppingPoint})`
      : `${toCap}: ${ticket.to}`,
    dateLine,
    seatPart,
    ticket.mode === 'train' && ticket.status ? `Status: ${ticket.status}` : null,
    seatPrefBadge ? `Preference: ${seatPrefBadge}` : null,
    pricing.sellingPrice
      ? `Fare: *₹${pricing.sellingPrice}${fareSuffix ? ` ${fareSuffix}` : ''}*${
          pricing.hasDiscount
            ? ` (Original ₹${pricing.originalPrice}, ${pricing.discountPercent}% off)`
            : ''
        }`
      : null,
    '',
    `Is this ${unitLabel} still available?`,
    ticket.id ? '' : null,
    ticket.id ? buildShortTicketUrl(ticket) : null,
  ]
    .filter((line) => line !== null)
    .join('\n');

  return `https://wa.me/91${ticket.phone}?text=${encodeURIComponent(text)}`;
}

export function buildPublicShareMessage(ticket) {
  if (!ticket) return '';
  const pricing = getTicketPricing(ticket);
  const unitLabel = getUnitLabel(ticket.mode);
  const hasQty = showsTicketCount(ticket.mode);
  const fareSuffix = getFarePerSuffix(ticket.mode);
  const routeLabels = getRouteCardLabels(ticket.mode);
  const fromCap = routeLabels.waFrom;
  const toCap = routeLabels.waTo;
  const shareUrl = buildShortTicketUrl(ticket);
  const verifiedTag = ticket.whatsappVerified ? ' · Verified Seller' : '';

  return [
    `*catch your ticket* · ${ticket.mode} ${unitLabel}${verifiedTag}`,
    '',
    hasQty
      ? `*${ticket.serviceName}* (${formatTicketCount(pricing.ticketCount, ticket.mode)})`
      : `*${ticket.serviceName}*`,
    isSwappableRouteMode(ticket.mode)
      ? `${fromCap}: ${ticket.from} → ${toCap}: ${ticket.to}`
      : ticket.mode === 'voucher'
        ? `${fromCap}: ${ticket.from} · ${toCap}: ${ticket.to}`
        : `${toCap}: ${ticket.to} · ${fromCap}: ${ticket.from}`,
    `${ticket.mode === 'voucher' ? 'Valid till' : 'Date'}: ${formatDisplayDate(ticket.date)}${
      showsTimeField(ticket.mode) && ticket.departureTime
        ? ` · ${formatDisplayTime(ticket.departureTime)}`
        : ''
    }`,
    showsSeatClass(ticket.mode) && ticket.seatClass
      ? `${getWhatsAppSeatLabel(ticket.mode)}: ${ticket.seatClass}`
      : null,
    pricing.sellingPrice
      ? `Fare: *₹${pricing.sellingPrice}${fareSuffix ? ` ${fareSuffix}` : ''}*${
          pricing.hasDiscount ? ` (${pricing.discountPercent}% off)` : ''
        }`
      : null,
    '',
    'Connect directly on WhatsApp via catchyourticket.in:',
    shareUrl,
  ]
    .filter((line) => line !== null)
    .join('\n');
}

export function buildFriendWhatsAppShareHref(ticket) {
  return `https://wa.me/?text=${encodeURIComponent(buildPublicShareMessage(ticket))}`;
}

export function buildTelegramShareHref(ticket) {
  if (!ticket) return 'https://t.me';
  const url = buildShortTicketUrl(ticket);
  const pricing = getTicketPricing(ticket);
  const fareSuffix = showsTicketCount(ticket.mode)
    ? `/${getUnitLabel(ticket.mode)}`
    : '';
  const place = isSwappableRouteMode(ticket.mode)
    ? `${ticket.from} → ${ticket.to}`
    : ticket.mode === 'voucher'
      ? `${ticket.from} · ${ticket.to}`
      : `${ticket.to}, ${ticket.from}`;
  const countPart = showsTicketCount(ticket.mode)
    ? ` (${formatTicketCount(pricing.ticketCount, ticket.mode)})`
    : '';
  const summary = `${ticket.serviceName}${countPart} · ${place} · ${formatDisplayDate(ticket.date)}${pricing.sellingPrice ? ` · ₹${pricing.sellingPrice}${fareSuffix}` : ''} — via catch your ticket`;
  return `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(summary)}`;
}

export function buildEmailShareHref(ticket) {
  if (!ticket) return 'mailto:';
  const place = isSwappableRouteMode(ticket.mode)
    ? `${ticket.from} to ${ticket.to}`
    : ticket.mode === 'voucher'
      ? `${ticket.from} (${ticket.to})`
      : `${ticket.to}, ${ticket.from}`;
  const subject = `${ticket.serviceName} · ${place} (${formatDisplayDate(ticket.date)}) | catch your ticket`;
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(buildPublicShareMessage(ticket))}`;
}

export async function shareTicketListing(ticket) {
  if (!ticket) return { ok: false };
  const url = buildShortTicketUrl(ticket) || buildTicketAbsoluteUrl(ticket);
  const pricing = getTicketPricing(ticket);
  const fareSuffix = showsTicketCount(ticket.mode)
    ? `/${getUnitLabel(ticket.mode)}`
    : '';
  const placeTitle = isSwappableRouteMode(ticket.mode)
    ? `${ticket.from} to ${ticket.to}`
    : ticket.mode === 'voucher'
      ? `${ticket.from} · ${ticket.to}`
      : `${ticket.to}, ${ticket.from}`;
  const title = `${ticket.serviceName} · ${placeTitle} | catch your ticket`;
  const pricePart = pricing.sellingPrice
    ? ` — ₹${pricing.sellingPrice}${fareSuffix}`
    : '';
  const lead = showsTicketCount(ticket.mode)
    ? `${formatTicketCount(pricing.ticketCount, ticket.mode)} (${ticket.mode})`
    : `${ticket.mode} ${getUnitLabel(ticket.mode)}`;
  const placeDesc = isSwappableRouteMode(ticket.mode)
    ? `from ${ticket.from} to ${ticket.to}`
    : `at ${ticket.to}, ${ticket.from}`;
  const text = `${lead} ${placeDesc} on ${formatDisplayDate(ticket.date)}${pricePart} — on catch your ticket`;

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text, url });
      return { ok: true, method: 'share' };
    } catch (err) {
      if (err?.name === 'AbortError') {
        return { ok: false, cancelled: true };
      }
    }
  }

  try {
    await navigator.clipboard.writeText(url);
    return { ok: true, method: 'copy' };
  } catch {
    return { ok: false };
  }
}
