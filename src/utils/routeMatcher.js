export function matchesField(fieldValue, query) {
  const clean = (query || '').trim().toLowerCase();
  if (!clean) return true;

  const target = (fieldValue || '').toLowerCase();
  if (target.includes(clean)) return true;

  const codeMatch = clean.match(/\(([a-z0-9]{2,5})\)/i);
  if (codeMatch && target.includes(`(${codeMatch[1].toLowerCase()})`)) {
    return true;
  }

  const tokens = clean
    .replace(/[()]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !['jn', 'city', 'cant', 'cantt'].includes(t));

  return tokens.some((token) => target.includes(token));
}

export function findStopIndex(stops, query) {
  const clean = (query || '').trim().toLowerCase();
  if (!clean || !Array.isArray(stops) || stops.length === 0) return -1;

  const codeMatch = clean.match(/\(([a-z0-9]{2,5})\)/i);
  const queryCode = codeMatch ? codeMatch[1].toLowerCase() : clean;
  const nameTokens = clean
    .replace(/[()]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !['jn', 'city', 'cant', 'cantt'].includes(t));

  return stops.findIndex((stop) => {
    const sCode = (stop.code || '').toLowerCase();
    const sName = (stop.name || '').toLowerCase();
    if (sCode && (sCode === queryCode || clean === sCode)) return true;
    if (sName && sName.includes(clean)) return true;
    return nameTokens.some((token) => sName.includes(token));
  });
}

export function evaluateTicketMatch(ticket, fromQuery, toQuery) {
  const hasFrom = (fromQuery || '').trim() !== '';
  const hasTo = (toQuery || '').trim() !== '';

  if (!hasFrom && !hasTo) {
    return { matched: true, matchType: 'all' };
  }

  const directFrom =
    !hasFrom ||
    matchesField(ticket.from, fromQuery) ||
    matchesField(ticket.boardingPoint, fromQuery);
  const directTo =
    !hasTo ||
    matchesField(ticket.to, toQuery) ||
    matchesField(ticket.droppingPoint, toQuery);

  if (directFrom && directTo) {
    return { matched: true, matchType: 'direct' };
  }

  // Check ordered intermediate stops from cached train route
  const stops = ticket.routeStops;
  if (Array.isArray(stops) && stops.length > 1) {
    const hostFromIdx = findStopIndex(stops, ticket.from);
    const hostToIdx = findStopIndex(stops, ticket.to);
    const minBound = hostFromIdx >= 0 ? hostFromIdx : 0;
    const maxBound = hostToIdx >= 0 ? hostToIdx : stops.length - 1;

    const qFromIdx = hasFrom
      ? directFrom
        ? minBound
        : findStopIndex(stops, fromQuery)
      : minBound;
    const qToIdx = hasTo
      ? directTo
        ? maxBound
        : findStopIndex(stops, toQuery)
      : maxBound;

    const inHostLeg =
      qFromIdx >= minBound &&
      qToIdx <= maxBound &&
      (!hasFrom || !hasTo || qFromIdx < qToIdx);

    if (qFromIdx >= 0 && qToIdx >= 0 && inHostLeg) {
      return { matched: true, matchType: 'via' };
    }
  }

  // Fallback check against host-entered notes / via stops
  const fromOk =
    directFrom || (hasFrom && matchesField(ticket.notes, fromQuery));
  const toOk =
    directTo || (hasTo && matchesField(ticket.notes, toQuery));

  if (fromOk && toOk) {
    return { matched: true, matchType: 'via' };
  }

  return { matched: false, matchType: 'none' };
}

export function isSwappableRouteMode(mode) {
  return mode === 'train' || mode === 'bus' || mode === 'cab';
}

export function getRouteCardLabels(mode) {
  if (mode === 'cab') {
    return { from: 'pickup', to: 'drop', waFrom: 'Pickup', waTo: 'Drop' };
  }
  if (mode === 'movie') {
    return {
      from: 'city / area',
      to: 'theatre / mall / screen',
      waFrom: 'City',
      waTo: 'Theatre',
    };
  }
  if (mode === 'event') {
    return {
      from: 'city / area',
      to: 'venue / arena / hall',
      waFrom: 'City',
      waTo: 'Venue',
    };
  }
  if (mode === 'hotel') {
    return {
      from: 'city / location',
      to: 'property / area',
      waFrom: 'City',
      waTo: 'Area',
    };
  }
  if (mode === 'voucher') {
    return {
      from: 'brand / platform',
      to: 'valid where / online',
      waFrom: 'Platform',
      waTo: 'Valid At',
    };
  }
  return { from: 'from', to: 'to', waFrom: 'From', waTo: 'To' };
}

export function doesTicketMatchUrgentRequest(ticket, urgentReq) {
  if (!ticket || !urgentReq) return { matched: false, matchType: 'none' };
  if (ticket.availability === 'sold') return { matched: false, matchType: 'none' };
  if (
    urgentReq.mode &&
    urgentReq.mode !== 'all' &&
    ticket.mode &&
    ticket.mode !== urgentReq.mode
  ) {
    return { matched: false, matchType: 'none' };
  }
  if (!ticket.date || !urgentReq.date || ticket.date !== urgentReq.date) {
    return { matched: false, matchType: 'none' };
  }
  if (!ticket.from?.trim() || !ticket.to?.trim()) {
    return { matched: false, matchType: 'none' };
  }

  return evaluateTicketMatch(ticket, urgentReq.from, urgentReq.to);
}
