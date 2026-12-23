export function getTicketPricing(ticket) {
  const sellingPrice = Number(ticket?.price) || 0;
  const originalPrice = Number(ticket?.originalPrice) || 0;
  const ticketCount = Math.max(1, Math.min(20, Number(ticket?.ticketCount) || 1));
  const rawSavings =
    sellingPrice > 0 && originalPrice > sellingPrice
      ? originalPrice - sellingPrice
      : 0;
  const discountPercent =
    rawSavings > 0 ? Math.round((rawSavings / originalPrice) * 100) : 0;
  const hasDiscount = rawSavings > 0 && discountPercent > 0;
  const savings = hasDiscount ? rawSavings : 0;

  return {
    sellingPrice,
    originalPrice,
    ticketCount,
    hasDiscount,
    savings,
    discountPercent,
  };
}

export function getUnitLabel(mode) {
  return mode === 'cab' ? 'seat' : 'ticket';
}

export function getSeatClassLabel(mode) {
  if (mode === 'cab') return 'seat & cab type';
  if (mode === 'event') return 'pass tier & seat';
  return 'class & seat';
}

export function showsSeatClass(mode) {
  return mode !== 'cab' && mode !== 'movie';
}

export function getDefaultSeatClass(mode) {
  return mode === 'cab' ? 'Shared Seat' : 'Standard';
}

export function getScheduleLabels(mode) {
  if (mode === 'movie') {
    return { dateLabel: 'show date', timeLabel: 'show time' };
  }
  if (mode === 'event') {
    return { dateLabel: 'event date', timeLabel: 'event time' };
  }
  return { dateLabel: 'journey date', timeLabel: 'journey time' };
}

export function formatTicketCount(count, mode) {
  const n = Math.max(1, Number(count) || 1);
  const unit = getUnitLabel(mode);
  return n === 1 ? `1 ${unit}` : `${n} ${unit}s`;
}
