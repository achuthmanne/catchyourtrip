import { supabase } from '../lib/supabaseClient';
import { isTicketExpired } from '../utils/expiry';
import {
  getTodayIsoDate,
  validateTrainAccountPolicy,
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

export async function addTicket(ticket) {
  const today = getTodayIsoDate();

  if (ticket.mode === 'train' && ticket.hostId) {
    const { data: existingRows } = await supabase
      .from('tickets')
      .select(
        'id, mode, train_number, service_name, origin, destination, journey_date, seat_class, ticket_count, availability',
      )
      .eq('host_id', ticket.hostId)
      .eq('mode', 'train')
      .gte('journey_date', today);

    const policy = validateTrainAccountPolicy({
      candidate: ticket,
      existingTickets: Array.isArray(existingRows) ? existingRows : [],
    });

    if (!policy.ok) {
      return { ok: false, error: policy.error };
    }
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
    const errText = String(error?.message || '');
    if (errText.includes('TRAIN_DUPLICATE_LISTING')) {
      return {
        ok: false,
        error:
          'duplicate listing — you already have an active ticket for this train, date & class in My Tickets.',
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
          'account session needs refresh — please sign out and sign in again, then publish.',
      };
    }
    return {
      ok: false,
      error: errText
        ? `could not publish ticket: ${errText}`
        : 'could not publish ticket — please try again.',
    };
  }

  return { ok: true, ticket: mapRowToTicket(data) };
}

export async function updateTicketAvailability(id, availability) {
  const today = getTodayIsoDate();

  if (availability !== 'sold') {
    const { data: currentRow } = await supabase
      .from('tickets')
      .select(
        'id, host_id, mode, train_number, service_name, origin, destination, journey_date, seat_class, ticket_count, availability',
      )
      .eq('id', id)
      .maybeSingle();

    if (currentRow && currentRow.mode === 'train') {
      const { data: existingRows } = await supabase
        .from('tickets')
        .select(
          'id, mode, train_number, service_name, origin, destination, journey_date, seat_class, ticket_count, availability',
        )
        .eq('host_id', currentRow.host_id)
        .eq('mode', 'train')
        .gte('journey_date', today);

      const policy = validateTrainAccountPolicy({
        candidate: { ...currentRow, availability },
        existingTickets: Array.isArray(existingRows) ? existingRows : [],
        excludeTicketId: id,
      });

      if (!policy.ok) {
        return { ok: false, error: policy.error };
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
    const errText = String(error?.message || '');
    if (errText.includes('TRAIN_DUPLICATE_LISTING')) {
      return {
        ok: false,
        error:
          'cannot reactivate — another active listing already exists for this train, date & class.',
      };
    }
    if (errText.includes('TRAIN_LIMIT_')) {
      return {
        ok: false,
        error:
          'cannot reactivate — max 3 active train tickets allowed per account.',
      };
    }
    return { ok: false, error: 'could not update ticket status.' };
  }

  return { ok: true, ticket: mapRowToTicket(data) };
}

export async function deleteTicket(id) {
  const { error } = await supabase.from('tickets').delete().eq('id', id);
  return !error;
}
