export function formatDisplayTime(timeStr) {
  if (!timeStr) return '—';
  const clean = String(timeStr).trim();
  if (!clean) return '—';
  if (/\b(am|pm)\b/i.test(clean)) return clean.toUpperCase();

  const match = clean.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return clean;

  const hours = Number(match[1]);
  const minutes = match[2];
  if (Number.isNaN(hours) || hours < 0 || hours > 23) return clean;

  const period = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes} ${period}`;
}
