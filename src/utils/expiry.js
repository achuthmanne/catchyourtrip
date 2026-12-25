const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
export const SCHEDULED_MODE_GRACE_MS = 15 * 60 * 1000;

const END_OF_DAY_MODES = new Set(['hotel', 'voucher']);

export function getTodayIstIsoDate(nowMs = Date.now()) {
  return new Date(nowMs + IST_OFFSET_MS).toISOString().slice(0, 10);
}

export function getTicketExpiryEpochMs(ticket) {
  const dateStr = String(ticket?.date ?? ticket?.journey_date ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return null;
  }

  const mode = String(ticket?.mode || '').trim().toLowerCase();
  const rawTime = String(
    ticket?.departureTime ?? ticket?.departure_time ?? '',
  ).trim();
  const timeMatch = rawTime.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);

  if (!END_OF_DAY_MODES.has(mode) && timeMatch) {
    const hours = Number(timeMatch[1]);
    const mins = Number(timeMatch[2]);
    if (hours >= 0 && hours <= 23 && mins >= 0 && mins <= 59) {
      const hh = String(hours).padStart(2, '0');
      const mm = String(mins).padStart(2, '0');
      const scheduledMs = Date.parse(`${dateStr}T${hh}:${mm}:00+05:30`);
      if (!Number.isNaN(scheduledMs)) {
        return scheduledMs + SCHEDULED_MODE_GRACE_MS;
      }
    }
  }

  const eodMs = Date.parse(`${dateStr}T23:59:59.999+05:30`);
  return Number.isNaN(eodMs) ? null : eodMs;
}

export function isTicketExpired(ticket, nowMs = Date.now()) {
  if (!ticket) return true;
  const expiryMs = getTicketExpiryEpochMs(ticket);
  if (expiryMs === null) return false;
  return nowMs >= expiryMs;
}

export function hasScheduledTimePassedToday({
  mode,
  date,
  departureTime,
  nowMs = Date.now(),
}) {
  const cleanMode = String(mode || '').trim().toLowerCase();
  if (END_OF_DAY_MODES.has(cleanMode)) return false;

  const dateStr = String(date || '').trim();
  if (!dateStr || dateStr !== getTodayIstIsoDate(nowMs)) return false;

  const timeMatch = String(departureTime || '')
    .trim()
    .match(/^(\d{1,2}):(\d{2})/);
  if (!timeMatch) return false;

  const hours = Number(timeMatch[1]);
  const mins = Number(timeMatch[2]);
  if (hours < 0 || hours > 23 || mins < 0 || mins > 59) return false;

  const hh = String(hours).padStart(2, '0');
  const mm = String(mins).padStart(2, '0');
  const scheduledMs = Date.parse(`${dateStr}T${hh}:${mm}:00+05:30`);
  return !Number.isNaN(scheduledMs) && nowMs > scheduledMs;
}
