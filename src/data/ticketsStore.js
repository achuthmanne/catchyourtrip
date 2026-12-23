import { supabase } from '../lib/supabaseClient';

function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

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

  return data.map(mapRowToTicket);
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

  return data.map(mapRowToTicket);
}

export async function addTicket(ticket) {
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
    ticket_count: Math.max(1, Math.min(20, Number(ticket.ticketCount) || 1)),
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
    return { ok: false, error: 'could not publish ticket — please try again.' };
  }

  return { ok: true, ticket: mapRowToTicket(data) };
}

export async function updateTicketAvailability(id, availability) {
  const { data, error } = await supabase
    .from('tickets')
    .update({ availability })
    .eq('id', id)
    .select('*')
    .single();

  if (error || !data) {
    return { ok: false };
  }

  return { ok: true, ticket: mapRowToTicket(data) };
}

export async function deleteTicket(id) {
  const { error } = await supabase.from('tickets').delete().eq('id', id);
  return !error;
}
