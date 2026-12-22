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

export function formatTicketCount(count) {
  const n = Math.max(1, Number(count) || 1);
  return n === 1 ? '1 ticket' : `${n} tickets`;
}
