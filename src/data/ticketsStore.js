import { supabase } from '../lib/supabaseClient';
import { isTicketExpired } from '../utils/expiry';
import {
  findDuplicateListing,
  getTodayIsoDate,
  validateListingPolicy,
} from '../utils/trainLimits';

function mapRowToTicket(row) {
  return {
    id: row.id,
    hostId: row.host_id,
    mode: row.mode,
    trainNumber: row.train_number || '',
    routeStops: Array.isArray(row.route_stops) ? row.route_stops : [],
    boardingPoint: row.boarding_point || '',
    droppingPoint: row.dropping_point || '',
    seatPreference: row.seat_preference || 'any',
    serviceName: row.service_name,
    from: row.origin,
    to: row.destination,
    date: row.journey_date,
    arrivalDate: row.arrival_date || '',
    departureTime: row.departure_time || '',
    arrivalTime: row.arrival_time || '',
    seatClass: row.seat_class,
    status: row.ticket_status,
    price: row.price !== null && row.price !== undefined ? String(row.price) : '',
    originalPrice:
      row.original_price !== null && row.original_price !== undefined
        ? String(row.original_price)
        : '',
    ticketCount:
      row.ticket_count !== null && row.ticket_count !== undefined
        ? Number(row.ticket_count)
        : 1,
    isNegotiable: Boolean(row.is_negotiable),
    originalPriceOnly: row.original_price_only,
    phone: row.whatsapp_phone,
    whatsappVerified:
      typeof row.whatsapp_verified === 'boolean' ? row.whatsapp_verified : null,
    likesCount: Number(row.likes_count) || 0,
    dislikesCount: Number(row.dislikes_count) || 0,
    isHidden: Boolean(row.is_hidden),
    hiddenReason: row.hidden_reason || '',
    hostName: row.host_name,
    notes: row.notes || '',
    availability: row.availability,
    createdAt: row.created_at,
  };
}

export async function loadActivePublicTickets() {
  const today = getTodayIsoDate();
  const { data, error } = await supabase
    .from('active_tickets')
    .select('*')
    .gte('journey_date', today)
    .order('created_at', { ascending: false });

  if (error || !data) {
    return [];
  }

  return data.map(mapRowToTicket).filter((ticket) => !isTicketExpired(ticket));
}

export async function loadPublicTicketById(ticketId) {
  const cleanId = String(ticketId || '').trim();
  if (!cleanId) return null;
  const today = getTodayIsoDate();

  const { data, error } = await supabase
    .from('active_tickets')
    .select('*')
    .eq('id', cleanId)
    .gte('journey_date', today)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  const mapped = mapRowToTicket(data);
  return isTicketExpired(mapped) ? null : mapped;
}

export async function loadHostTickets(hostId) {
  if (!hostId) return [];
  const today = getTodayIsoDate();

  // Auto-remove expired tickets for this host whose travel date has passed
  await supabase
    .from('tickets')
    .delete()
    .eq('host_id', hostId)
    .lt('journey_date', today);

  const { data, error } = await supabase
    .from('tickets')
    .select('*')
    .eq('host_id', hostId)
    .gte('journey_date', today)
    .order('created_at', { ascending: false });

  if (error || !data) {
    return [];
  }

  const mapped = data.map(mapRowToTicket);
  const expiredIds = mapped.filter((t) => isTicketExpired(t)).map((t) => t.id);
  if (expiredIds.length > 0) {
    await supabase
      .from('tickets')
      .delete()
      .eq('host_id', hostId)
      .in('id', expiredIds);
  }

  return mapped.filter((t) => !isTicketExpired(t));
}

function mapTicketMutationError(error, fallbackMessage) {
  const errText = String(error?.message || '');
  if (errText.includes('TRAIN_DUPLICATE_LISTING')) {
    return {
      ok: false,
      error:
        'duplicate listing — you already have an active ticket for this train, date & class in My Tickets.',
    };
  }
  if (errText.includes('LISTING_DUPLICATE')) {
    return {
      ok: false,
      error:
        'duplicate listing — you already have an active listing with these exact details in My Tickets.',
    };
  }
  if (errText.includes('TRAIN_LIMIT_')) {
    return {
      ok: false,
      error:
        'account limit reached — max 3 active train tickets allowed per account.',
    };
  }
  if (errText.includes('mode_check')) {
    return {
      ok: false,
      error:
        'this category is not enabled in the database yet — run supabase/setup_all_modes.sql in Supabase SQL Editor.',
    };
  }
  if (errText.includes('row-level security') || errText.includes('foreign key')) {
    return {
      ok: false,
      error:
        'account session needs refresh — please sign out and sign in again, then retry.',
    };
  }
  return {
    ok: false,
    error: errText ? `${fallbackMessage}: ${errText}` : fallbackMessage,
  };
}

async function checkListingConflicts({
  hostId,
  mode,
  date,
  phone,
  candidate,
  excludeTicketId = null,
}) {
  const today = getTodayIsoDate();

  if (hostId) {
    const { data: existingRows } = await supabase
      .from('tickets')
      .select(
        'id, mode, train_number, service_name, origin, destination, journey_date, departure_time, seat_class, ticket_count, availability',
      )
      .eq('host_id', hostId)
      .eq('mode', mode)
      .gte('journey_date', today);

    const policy = validateListingPolicy({
      candidate,
      existingTickets: Array.isArray(existingRows) ? existingRows : [],
      excludeTicketId,
    });

    if (!policy.ok) {
      return { ok: false, error: policy.error };
    }
  }

  const cleanPhone = String(phone || '').trim();
  if (cleanPhone && date) {
    const { data: phoneRows } = await supabase
      .from('active_tickets')
      .select(
        'id, mode, train_number, service_name, origin, destination, journey_date, departure_time, seat_class, availability',
      )
      .eq('whatsapp_phone', cleanPhone)
      .eq('mode', mode)
      .eq('journey_date', date);

    const phoneDuplicate = findDuplicateListing(
      candidate,
      Array.isArray(phoneRows) ? phoneRows : [],
      excludeTicketId,
    );

    if (phoneDuplicate) {
      return {
        ok: false,
        error:
          'duplicate listing — an active listing with these exact details already exists for this WhatsApp number.',
      };
    }
  }

  return { ok: true };
}

export async function addTicket(ticket) {
  const conflictCheck = await checkListingConflicts({
    hostId: ticket.hostId,
    mode: ticket.mode,
    date: ticket.date,
    phone: ticket.phone,
    candidate: ticket,
  });

  if (!conflictCheck.ok) {
    return conflictCheck;
  }

  const payload = {
    host_id: ticket.hostId,
    mode: ticket.mode,
    train_number: ticket.trainNumber || '',
    route_stops: Array.isArray(ticket.routeStops) ? ticket.routeStops : [],
    boarding_point: ticket.boardingPoint || '',
    dropping_point: ticket.droppingPoint || '',
    seat_preference: ticket.seatPreference || 'any',
    service_name: ticket.serviceName,
    origin: ticket.from,
    destination: ticket.to,
    journey_date: ticket.date,
    arrival_date: ticket.arrivalDate || null,
    departure_time: ticket.departureTime || '',
    arrival_time: ticket.arrivalTime || '',
    seat_class: ticket.seatClass || 'Standard',
    ticket_status: ticket.status || 'Confirmed',
    price: ticket.price ? Number(ticket.price) : null,
    original_price: ticket.originalPrice ? Number(ticket.originalPrice) : null,
    ticket_count: Math.max(
      1,
      Math.min(ticket.mode === 'train' ? 3 : 20, Number(ticket.ticketCount) || 1),
    ),
    is_negotiable: Boolean(ticket.isNegotiable),
    original_price_only: Boolean(ticket.originalPriceOnly),
    whatsapp_phone: ticket.phone,
    whatsapp_verified: Boolean(ticket.whatsappVerified),
    host_name: ticket.hostName || 'Verified Traveler',
    notes: ticket.notes || '',
    availability: 'available',
  };

  const { data, error } = await supabase
    .from('tickets')
    .insert(payload)
    .select('*')
    .single();

  if (error || !data) {
    console.error('[addTicket] Supabase insert failed:', error);
    return mapTicketMutationError(error, 'could not publish ticket');
  }

  return { ok: true, ticket: mapRowToTicket(data) };
}

export async function updateTicket(id, updates) {
  const { data: currentRow } = await supabase
    .from('tickets')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (!currentRow) {
    return { ok: false, error: 'ticket not found.' };
  }

  const mode = currentRow.mode;
  const maxCount = mode === 'train' ? 3 : 20;
  const nextCount = Math.max(
    1,
    Math.min(maxCount, Number(updates.ticketCount ?? currentRow.ticket_count) || 1),
  );
  const nextDate = String(updates.date ?? currentRow.journey_date ?? '').trim();
  const nextPhone = String(updates.phone ?? currentRow.whatsapp_phone ?? '').trim();
  const phoneChanged = nextPhone !== String(currentRow.whatsapp_phone || '').trim();
  const nextVerified = phoneChanged
    ? Boolean(updates.whatsappVerified)
    : Boolean(updates.whatsappVerified ?? currentRow.whatsapp_verified);

  const updatePayload = {
    service_name:
      mode === 'train'
        ? currentRow.service_name
        : String(updates.serviceName ?? currentRow.service_name).trim() ||
          currentRow.service_name,
    journey_date: nextDate,
    departure_time: String(
      updates.departureTime ?? currentRow.departure_time ?? '',
    ).trim(),
    seat_class:
      String(updates.seatClass ?? currentRow.seat_class ?? 'Standard').trim() ||
      'Standard',
    seat_preference:
      mode === 'bus' || mode === 'cab'
        ? updates.seatPreference || currentRow.seat_preference || 'any'
        : currentRow.seat_preference || 'any',
    boarding_point:
      mode === 'bus'
        ? String(updates.boardingPoint ?? currentRow.boarding_point ?? '').trim()
        : currentRow.boarding_point || '',
    dropping_point:
      mode === 'bus'
        ? String(updates.droppingPoint ?? currentRow.dropping_point ?? '').trim()
        : currentRow.dropping_point || '',
    ticket_status:
      mode === 'train'
        ? String(updates.status ?? currentRow.ticket_status ?? 'Confirmed').trim() ||
          'Confirmed'
        : currentRow.ticket_status || 'Confirmed',
    price: updates.price ? Number(updates.price) : null,
    original_price: updates.originalPrice ? Number(updates.originalPrice) : null,
    ticket_count: nextCount,
    whatsapp_phone: nextPhone,
    whatsapp_verified: nextVerified,
    notes: String(updates.notes ?? '').trim(),
  };

  if (currentRow.availability !== 'sold') {
    const conflictCheck = await checkListingConflicts({
      hostId: currentRow.host_id,
      mode,
      date: updatePayload.journey_date,
      phone: updatePayload.whatsapp_phone,
      candidate: {
        ...currentRow,
        ...updatePayload,
      },
      excludeTicketId: id,
    });

    if (!conflictCheck.ok) {
      return conflictCheck;
    }
  }

  const { data, error } = await supabase
    .from('tickets')
    .update(updatePayload)
    .eq('id', id)
    .select('*')
    .single();

  if (error || !data) {
    console.error('[updateTicket] Supabase update failed:', error);
    return mapTicketMutationError(error, 'could not update ticket');
  }

  return { ok: true, ticket: mapRowToTicket(data) };
}

export async function updateTicketAvailability(id, availability) {
  if (availability !== 'sold') {
    const { data: currentRow } = await supabase
      .from('tickets')
      .select(
        'id, host_id, mode, train_number, service_name, origin, destination, journey_date, departure_time, seat_class, ticket_count, whatsapp_phone, availability',
      )
      .eq('id', id)
      .maybeSingle();

    if (currentRow) {
      const conflictCheck = await checkListingConflicts({
        hostId: currentRow.host_id,
        mode: currentRow.mode,
        date: currentRow.journey_date,
        phone: currentRow.whatsapp_phone,
        candidate: { ...currentRow, availability },
        excludeTicketId: id,
      });

      if (!conflictCheck.ok) {
        return conflictCheck;
      }
    }
  }

  const { data, error } = await supabase
    .from('tickets')
    .update({ availability })
    .eq('id', id)
    .select('*')
    .single();

  if (error || !data) {
    return mapTicketMutationError(error, 'could not update ticket status');
  }

  return { ok: true, ticket: mapRowToTicket(data) };
}

export async function deleteTicket(id) {
  const { error } = await supabase.from('tickets').delete().eq('id', id);
  return !error;
}
