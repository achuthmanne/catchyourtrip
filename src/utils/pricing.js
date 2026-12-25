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

export function showsTicketCount(mode) {
  return mode !== 'hotel';
}

export function showsTimeField(mode) {
  return mode !== 'voucher';
}

export function getUnitLabel(mode) {
  if (mode === 'cab') return 'seat';
  if (mode === 'hotel') return 'booking';
  if (mode === 'voucher') return 'voucher';
  return 'ticket';
}

export function getFareLabel(mode) {
  return showsTicketCount(mode) ? `fare (per ${getUnitLabel(mode)})` : 'fare';
}

export function getFarePerSuffix(mode) {
  return showsTicketCount(mode) ? `/ ${getUnitLabel(mode)}` : '';
}

export function getSeatClassLabel(mode) {
  if (mode === 'cab') return 'seat & cab type';
  if (mode === 'event') return 'pass tier & seat';
  if (mode === 'hotel') return 'room / stay type';
  if (mode === 'voucher') return 'voucher type';
  return 'class & seat';
}

export function getWhatsAppSeatLabel(mode) {
  if (mode === 'cab') return 'Seat / Type';
  if (mode === 'event') return 'Pass / Tier';
  if (mode === 'hotel') return 'Room / Stay';
  if (mode === 'voucher') return 'Voucher Type';
  return 'Class / Seat';
}

export function showsSeatClass(mode) {
  return mode !== 'cab' && mode !== 'movie';
}

export function getDefaultSeatClass(mode) {
  if (mode === 'cab') return 'Shared Seat';
  if (mode === 'hotel') return 'Standard Room';
  if (mode === 'voucher') return 'Gift Voucher';
  return 'Standard';
}

export function getScheduleLabels(mode) {
  if (mode === 'all') {
    return { dateLabel: 'date / valid till', timeLabel: 'time' };
  }
  if (mode === 'movie') {
    return { dateLabel: 'show date', timeLabel: 'show time' };
  }
  if (mode === 'event') {
    return { dateLabel: 'event date', timeLabel: 'event time' };
  }
  if (mode === 'hotel') {
    return { dateLabel: 'check-in date', timeLabel: 'check-in time' };
  }
  if (mode === 'voucher') {
    return { dateLabel: 'valid till', timeLabel: 'valid till' };
  }
  return { dateLabel: 'journey date', timeLabel: 'journey time' };
}

export function formatTicketCount(count, mode) {
  const n = Math.max(1, Number(count) || 1);
  const unit = getUnitLabel(mode);
  return n === 1 ? `1 ${unit}` : `${n} ${unit}s`;
}
