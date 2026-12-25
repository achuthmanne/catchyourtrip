import { getTodayIstIsoDate, isTicketExpired } from './expiry';

export const MAX_TRAIN_TICKETS_PER_ACCOUNT = 3;

export function getTodayIsoDate() {
  return getTodayIstIsoDate();
}

function normalizeText(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function resolveTrainIdentity(ticket) {
  const rawTrainNo = String(
    ticket?.trainNumber ?? ticket?.train_number ?? '',
  ).trim();
  const serviceName = String(
    ticket?.serviceName ?? ticket?.service_name ?? '',
  ).trim();

  const numMatch =
    rawTrainNo.match(/\b(\d{5})\b/)?.[1] ||
    serviceName.match(/\b(\d{5})\b/)?.[1] ||
    '';

  return numMatch || normalizeText(serviceName);
}

export function isActiveTrainTicket(ticket) {
  if (!ticket) return false;
  if (ticket.mode !== 'train') return false;
  if (ticket.availability === 'sold') return false;
  return !isTicketExpired(ticket);
}

export function getActiveTrainTicketCount(
  tickets = [],
  excludeTicketId = null,
) {
  const todayIso = getTodayIsoDate();
  return tickets.reduce((total, ticket) => {
    if (!ticket || (excludeTicketId && ticket.id === excludeTicketId)) {
      return total;
    }
    if (!isActiveTrainTicket(ticket, todayIso)) {
      return total;
    }
    const count = Math.max(
      1,
      Number(ticket.ticketCount ?? ticket.ticket_count) || 1,
    );
    return total + count;
  }, 0);
}

export function findDuplicateTrainListing(
  candidate,
  existingTickets = [],
  excludeTicketId = null,
) {
  if (!candidate || candidate.mode !== 'train') return null;

  const todayIso = getTodayIsoDate();
  const candidateTrain = resolveTrainIdentity(candidate);
  const candidateDate = String(
    candidate.date ?? candidate.journey_date ?? '',
  ).trim();
  const candidateFrom = normalizeText(candidate.from ?? candidate.origin);
  const candidateTo = normalizeText(candidate.to ?? candidate.destination);
  const candidateClass = normalizeText(
    candidate.seatClass ?? candidate.seat_class ?? 'Standard',
  );

  return (
    existingTickets.find((existing) => {
      if (!existing || (excludeTicketId && existing.id === excludeTicketId)) {
        return false;
      }
      if (!isActiveTrainTicket(existing, todayIso)) return false;

      const existingTrain = resolveTrainIdentity(existing);
      const existingDate = String(
        existing.date ?? existing.journey_date ?? '',
      ).trim();
      const existingFrom = normalizeText(existing.from ?? existing.origin);
      const existingTo = normalizeText(existing.to ?? existing.destination);
      const existingClass = normalizeText(
        existing.seatClass ?? existing.seat_class ?? 'Standard',
      );

      return (
        candidateTrain === existingTrain &&
        candidateDate === existingDate &&
        candidateFrom === existingFrom &&
        candidateTo === existingTo &&
        candidateClass === existingClass
      );
    }) || null
  );
}

function normalizeListingField(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function findDuplicateListing(
  candidate,
  existingTickets = [],
  excludeTicketId = null,
) {
  if (!candidate) return null;

  if (candidate.mode === 'train') {
    return findDuplicateTrainListing(
      candidate,
      existingTickets,
      excludeTicketId,
    );
  }

  const candidateMode = normalizeListingField(candidate.mode);
  const candidateDate = String(
    candidate.journey_date ?? candidate.date ?? '',
  ).trim();
  const candidateService = normalizeListingField(
    candidate.service_name ?? candidate.serviceName,
  );
  const candidateOrigin = normalizeListingField(
    candidate.origin ?? candidate.from,
  );
  const candidateDestination = normalizeListingField(
    candidate.destination ?? candidate.to,
  );
  const candidateClass = normalizeListingField(
    candidate.seat_class ?? candidate.seatClass ?? 'Standard',
  );
  const candidateTime = normalizeListingField(
    candidate.departure_time ?? candidate.departureTime,
  );

  if (!candidateMode || !candidateDate) return null;

  return (
    existingTickets.find((item) => {
      if (!item || (excludeTicketId && item.id === excludeTicketId)) {
        return false;
      }
      if (item.availability === 'sold' || isTicketExpired(item)) {
        return false;
      }
      if (normalizeListingField(item.mode) !== candidateMode) {
        return false;
      }

      const itemDate = String(item.journey_date ?? item.date ?? '').trim();
      if (itemDate !== candidateDate) return false;

      return (
        normalizeListingField(item.service_name ?? item.serviceName) ===
          candidateService &&
        normalizeListingField(item.origin ?? item.from) === candidateOrigin &&
        normalizeListingField(item.destination ?? item.to) ===
          candidateDestination &&
        normalizeListingField(item.seat_class ?? item.seatClass ?? 'Standard') ===
          candidateClass &&
        normalizeListingField(item.departure_time ?? item.departureTime) ===
          candidateTime
      );
    }) || null
  );
}

export function validateListingPolicy({
  candidate,
  existingTickets = [],
  excludeTicketId = null,
}) {
  if (candidate?.mode === 'train') {
    return validateTrainAccountPolicy({
      candidate,
      existingTickets,
      excludeTicketId,
    });
  }

  const duplicate = findDuplicateListing(
    candidate,
    existingTickets,
    excludeTicketId,
  );
  if (duplicate) {
    return {
      ok: false,
      error:
        'duplicate listing — you already have an active listing with these exact details in My Tickets.',
      activeCount: 0,
      remainingSlots: 0,
    };
  }

  return { ok: true, activeCount: 0, remainingSlots: 0 };
}

export function validateTrainAccountPolicy({
  candidate,
  existingTickets = [],
  excludeTicketId = null,
}) {
  const activeCount = getActiveTrainTicketCount(
    existingTickets,
    excludeTicketId,
  );
  const remainingSlots = Math.max(
    0,
    MAX_TRAIN_TICKETS_PER_ACCOUNT - activeCount,
  );

  if (!candidate || candidate.mode !== 'train') {
    return { ok: true, activeCount, remainingSlots };
  }

  const requestedCount = Number(
    candidate.ticketCount ?? candidate.ticket_count ?? 1,
  );

  if (
    !Number.isInteger(requestedCount) ||
    requestedCount < 1 ||
    requestedCount > MAX_TRAIN_TICKETS_PER_ACCOUNT
  ) {
    return {
      ok: false,
      error: `max ${MAX_TRAIN_TICKETS_PER_ACCOUNT} train tickets allowed per account`,
      activeCount,
      remainingSlots,
    };
  }

  const duplicate = findDuplicateTrainListing(
    candidate,
    existingTickets,
    excludeTicketId,
  );
  if (duplicate) {
    return {
      ok: false,
      error:
        'duplicate listing — you already have an active ticket for this train, date & class in My Tickets.',
      activeCount,
      remainingSlots,
    };
  }

  if (activeCount + requestedCount > MAX_TRAIN_TICKETS_PER_ACCOUNT) {
    if (remainingSlots === 0) {
      return {
        ok: false,
        error: `account limit reached (3/3 active train tickets) — mark a ticket sold or delete one in My Tickets first.`,
        activeCount,
        remainingSlots,
      };
    }
    return {
      ok: false,
      error: `only ${remainingSlots} train ticket ${
        remainingSlots === 1 ? 'slot' : 'slots'
      } left on your account (${activeCount}/3 active).`,
      activeCount,
      remainingSlots,
    };
  }

  return { ok: true, activeCount, remainingSlots };
}
