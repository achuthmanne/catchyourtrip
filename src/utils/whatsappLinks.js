import { formatTicketCount, getTicketPricing, getUnitLabel } from './pricing';
import { getRouteCardLabels } from './routeMatcher';
import { formatDisplayTime } from './timeFormat';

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

export function formatSeatPrefBadge(pref) {
  if (pref === 'female') return 'female seat only';
  if (pref === 'male') return 'male seat only';
  return '';
}

export function buildSeekerWhatsAppHref(ticket) {
  const seatPrefBadge = formatSeatPrefBadge(ticket.seatPreference);
  const pricing = getTicketPricing(ticket);
  const unitLabel = getUnitLabel(ticket.mode);
  const routeLabels = getRouteCardLabels(ticket.mode);
  const fromCap =
    routeLabels.from.charAt(0).toUpperCase() + routeLabels.from.slice(1);
  const toCap =
    routeLabels.to.charAt(0).toUpperCase() + routeLabels.to.slice(1);
  const text = [
    `Hi ${ticket.hostName || ''}!`,
    `I saw your ${ticket.mode} ${unitLabel} (${formatTicketCount(pricing.ticketCount, ticket.mode)}) on catch your ticket:`,
    `${ticket.serviceName}`,
    ticket.boardingPoint
      ? `${fromCap}: ${ticket.from} (Boarding: ${ticket.boardingPoint})`
      : `${fromCap}: ${ticket.from}`,
    ticket.droppingPoint
      ? `${toCap}: ${ticket.to} (Dropping: ${ticket.droppingPoint})`
      : `${toCap}: ${ticket.to}`,
    `Date: ${formatDisplayDate(ticket.date)}`,
    ticket.departureTime
      ? `Time: ${formatDisplayTime(ticket.departureTime)}`
      : null,
    ticket.seatClass
      ? `${ticket.mode === 'cab' ? 'Seat / Type' : 'Class/Seat'}: ${ticket.seatClass}`
      : null,
    ticket.mode === 'train' && ticket.status ? `Status: ${ticket.status}` : null,
    seatPrefBadge ? `Seat For: ${seatPrefBadge}` : null,
    pricing.sellingPrice
      ? `Fare: ₹${pricing.sellingPrice} / ${unitLabel}${
          pricing.hasDiscount
            ? ` (Original ₹${pricing.originalPrice}, ${pricing.discountPercent}% off)`
            : ''
        }`
      : null,
    '',
    `Is this ${unitLabel} still available?`,
  ]
    .filter(Boolean)
    .join('\n');

  return `https://wa.me/91${ticket.phone}?text=${encodeURIComponent(text)}`;
}
