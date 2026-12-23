import {
  SITE_ORIGIN,
  extractTicketIdFromSlug,
} from './ticketSlug';

export const VALID_ROUTE_MODES = ['train', 'bus', 'cab', 'movie', 'event', 'hotel'];

export function normalizeRouteMode(rawMode) {
  const clean = String(rawMode || '').trim().toLowerCase();
  return VALID_ROUTE_MODES.includes(clean) ? clean : 'train';
}

export function parseRoute(pathname = '/') {
  const cleanPath = String(pathname || '/').replace(/\/+$/, '') || '/';
  const segments = cleanPath.slice(1).split('/').filter(Boolean);
  const head = (segments[0] || '').toLowerCase();
  const second = segments[1] || '';
  const secondLower = second.toLowerCase();

  if (!head) {
    return { screen: 'splash', hostTab: 'host', mode: 'train', known: true };
  }
  if (head === 'privacy') {
    return { screen: 'privacy', hostTab: 'host', mode: 'train', known: true };
  }
  if (head === 'choose' || head === 'role') {
    return { screen: 'role', hostTab: 'host', mode: 'train', known: true };
  }
  if (head === 'my-tickets') {
    return { screen: 'host', hostTab: 'my-tickets', mode: 'train', known: true };
  }
  if (head === 'host') {
    return {
      screen: 'host',
      hostTab: 'host',
      mode: normalizeRouteMode(secondLower),
      known: !secondLower || VALID_ROUTE_MODES.includes(secondLower),
    };
  }
  if (head === 'seeker') {
    return {
      screen: 'seeker',
      hostTab: 'host',
      mode: normalizeRouteMode(secondLower),
      known: !secondLower || VALID_ROUTE_MODES.includes(secondLower),
    };
  }
  if (head === 'ticket' && second) {
    return {
      screen: 'ticket',
      hostTab: 'host',
      mode: 'train',
      ticketSlug: second,
      ticketId: extractTicketIdFromSlug(second),
      known: true,
    };
  }

  return { screen: 'splash', hostTab: 'host', mode: 'train', known: false };
}

export function buildRoutePath(route) {
  const screen = route?.screen || 'splash';
  const hostTab = route?.hostTab === 'my-tickets' ? 'my-tickets' : 'host';
  const mode = normalizeRouteMode(route?.mode);

  if (screen === 'privacy') return '/privacy';
  if (screen === 'role') return '/choose';
  if (screen === 'ticket') {
    const slug = route?.ticketSlug || route?.ticketId || '';
    return slug ? `/ticket/${slug}` : '/seeker';
  }
  if (screen === 'seeker') {
    return mode !== 'train' ? `/seeker/${mode}` : '/seeker';
  }
  if (screen === 'host') {
    if (hostTab === 'my-tickets') return '/my-tickets';
    return mode !== 'train' ? `/host/${mode}` : '/host';
  }
  return '/';
}

const MODE_SEO_COPY = {
  train: {
    title: 'Available Spare Train Tickets — catch your ticket',
    description:
      'Browse live available train tickets across India (Confirmed, RAC, Waitlist) with direct WhatsApp seller contact and verified listings.',
  },
  bus: {
    title: 'Available Spare Bus Tickets — catch your ticket',
    description:
      'Find spare AC sleeper, Volvo, and intercity bus tickets posted by verified travelers with instant WhatsApp contact.',
  },
  cab: {
    title: 'Shared Cabs & Spare Cab Seats — catch your ticket',
    description:
      'Find available shared cab rides, LPU campus to Delhi Airport drops, Chandigarh cabs, and spare car seats with direct WhatsApp contact.',
  },
  movie: {
    title: 'Spare Movie, Fan Show & Theatre Screening Tickets — catch your ticket',
    description:
      'Catch last-minute movie tickets, FDFS fan shows, live match cinema screenings, and theatre passes directly from verified hosts on WhatsApp.',
  },
  event: {
    title: 'Concert, Match, Workshop, Summit & Event Passes — catch your ticket',
    description:
      'Find spare concert tickets, cricket match passes, educational workshops, community meets, summits, and live event entries directly on WhatsApp.',
  },
  hotel: {
    title: 'Prepaid Hotel Rooms, Resorts, Villas & Airbnb Transfers — catch your ticket',
    description:
      'Find transferable non-refundable hotel rooms, resorts, villas, Airbnbs, and homestay bookings directly from verified hosts on WhatsApp.',
  },
};

export function getRouteSeoMeta(route) {
  const path = buildRoutePath(route);
  const mode = normalizeRouteMode(route?.mode);

  if (route?.screen === 'seeker') {
    const copy = MODE_SEO_COPY[mode] || MODE_SEO_COPY.train;
    return { ...copy, canonical: `${SITE_ORIGIN}${path}`, robots: 'index, follow' };
  }
  if (route?.screen === 'host') {
    if (route?.hostTab === 'my-tickets') {
      return {
        title: 'My Hosted Tickets — catch your ticket',
        description: 'Manage your live spare ticket listings on catch your ticket.',
        canonical: `${SITE_ORIGIN}/my-tickets`,
        robots: 'noindex, nofollow',
      };
    }
    return {
      title: 'Host a Spare Ticket or Seat — catch your ticket',
      description:
        'List your spare train, bus, cab, movie, event, or hotel ticket in seconds and connect directly with seekers on WhatsApp.',
      canonical: `${SITE_ORIGIN}${path}`,
      robots: 'index, follow',
    };
  }
  if (route?.screen === 'choose') {
    return {
      title: 'Find or Host Spare Tickets — catch your ticket',
      description:
        'Choose whether you want to catch an available spare ticket or list your unused ticket for trains, buses, cabs, movies, events, and hotels.',
      canonical: `${SITE_ORIGIN}/choose`,
      robots: 'index, follow',
    };
  }
  if (route?.screen === 'privacy') {
    return {
      title: 'Privacy Policy — catch your ticket',
      description: 'Privacy Policy for catch your ticket peer-to-peer ticket transfer platform.',
      canonical: `${SITE_ORIGIN}/privacy`,
      robots: 'index, follow',
    };
  }
  if (route?.screen === 'ticket') {
    return {
      title: 'Available Ticket Details — catch your ticket',
      description:
        'View live spare ticket or shared cab seat availability and message the seller directly on WhatsApp.',
      canonical: `${SITE_ORIGIN}${path}`,
      robots: 'index, follow',
    };
  }

  return {
    title: 'catch your ticket — Spare Train, Bus, Cab, Movie & Event Tickets',
    description:
      'Peer-to-peer marketplace to discover and transfer spare train, bus, shared cab, movie, event, and hotel tickets directly on WhatsApp.',
    canonical: `${SITE_ORIGIN}/`,
    robots: 'index, follow',
  };
}

export function applyDocumentSeo({ title, description, canonical, robots = 'index, follow' }) {
  if (typeof document === 'undefined') return;
  if (title) document.title = title;

  const setMeta = (attrName, attrValue, content) => {
    if (!content) return;
    let tag = document.querySelector(`meta[${attrName}="${attrValue}"]`);
    if (!tag) {
      tag = document.createElement('meta');
      tag.setAttribute(attrName, attrValue);
      document.head.appendChild(tag);
    }
    tag.setAttribute('content', content);
  };

  setMeta('name', 'description', description);
  setMeta('name', 'robots', robots);
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', description);
  setMeta('property', 'og:url', canonical);

  if (canonical) {
    let link = document.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      document.head.appendChild(link);
    }
    link.setAttribute('href', canonical);
  }
}
