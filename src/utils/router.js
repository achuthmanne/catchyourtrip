import {
  SITE_ORIGIN,
  extractTicketIdFromSlug,
} from './ticketSlug';
import {
  HOST_SEO_COPY,
  PAGE_SEO_COPY,
  SEEKER_SEO_COPY,
} from './seoCatalog.js';

export const VALID_ROUTE_MODES = [
  'train',
  'bus',
  'cab',
  'movie',
  'event',
  'hotel',
  'voucher',
];

export const VALID_SEEKER_MODES = ['all', ...VALID_ROUTE_MODES];

export function normalizeRouteMode(rawMode) {
  const clean = String(rawMode || '').trim().toLowerCase();
  return VALID_ROUTE_MODES.includes(clean) ? clean : 'train';
}

export function normalizeSeekerMode(rawMode) {
  const clean = String(rawMode || '').trim().toLowerCase();
  return VALID_SEEKER_MODES.includes(clean) ? clean : 'all';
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
  if (head === 'terms') {
    return { screen: 'terms', hostTab: 'host', mode: 'train', known: true };
  }
  if (head === 'admin') {
    return { screen: 'admin', hostTab: 'host', mode: 'train', known: true };
  }
  if (head === 'choose' || head === 'role') {
    return { screen: 'role', hostTab: 'host', mode: 'train', known: true };
  }
  if (head === 'my-tickets') {
    return { screen: 'host', hostTab: 'my-tickets', mode: 'train', known: true };
  }
  if (head === 'host') {
    const hasExplicitMode = VALID_ROUTE_MODES.includes(secondLower);
    return {
      screen: 'host',
      hostTab: 'host',
      mode: normalizeRouteMode(secondLower),
      hasExplicitMode,
      known: !secondLower || hasExplicitMode,
    };
  }
  if (head === 'seeker') {
    const hasExplicitMode = VALID_SEEKER_MODES.includes(secondLower);
    return {
      screen: 'seeker',
      hostTab: 'host',
      mode: normalizeSeekerMode(secondLower),
      hasExplicitMode,
      known: !secondLower || hasExplicitMode,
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
  if (screen === 'terms') return '/terms';
  if (screen === 'admin') return '/admin';
  if (screen === 'role') return '/choose';
  if (screen === 'ticket') {
    const slug = route?.ticketSlug || route?.ticketId || '';
    return slug ? `/ticket/${slug}` : '/seeker';
  }
  if (screen === 'seeker') {
    const seekerMode = normalizeSeekerMode(route?.mode);
    return seekerMode !== 'all' ? `/seeker/${seekerMode}` : '/seeker';
  }
  if (screen === 'host') {
    if (hostTab === 'my-tickets') return '/my-tickets';
    return mode !== 'train' ? `/host/${mode}` : '/host';
  }
  return '/';
}

export function getRouteSeoMeta(route) {
  const canonicalPath =
    route?.hasExplicitMode && route?.screen === 'seeker'
      ? normalizeSeekerMode(route.mode) === 'all'
        ? '/seeker'
        : `/seeker/${normalizeSeekerMode(route.mode)}`
      : route?.hasExplicitMode && route?.screen === 'host'
        ? `/host/${normalizeRouteMode(route.mode)}`
        : buildRoutePath(route);
  const mode = normalizeRouteMode(route?.mode);

  if (route?.screen === 'seeker') {
    const seekerMode = normalizeSeekerMode(route?.mode);
    const copy = SEEKER_SEO_COPY[seekerMode] || SEEKER_SEO_COPY.all;
    return { ...copy, canonical: `${SITE_ORIGIN}${canonicalPath}`, robots: 'index, follow' };
  }
  if (route?.screen === 'host') {
    if (route?.hostTab === 'my-tickets') {
      return {
        ...PAGE_SEO_COPY['my-tickets'],
        canonical: `${SITE_ORIGIN}/my-tickets`,
        robots: 'noindex, nofollow',
      };
    }
    const copy =
      route?.hasExplicitMode || route?.mode !== 'train'
        ? HOST_SEO_COPY[mode] || HOST_SEO_COPY.all
        : HOST_SEO_COPY.all;
    return { ...copy, canonical: `${SITE_ORIGIN}${canonicalPath}`, robots: 'index, follow' };
  }
  if (route?.screen === 'role' || route?.screen === 'choose') {
    return {
      ...PAGE_SEO_COPY.choose,
      canonical: `${SITE_ORIGIN}/choose`,
      robots: 'index, follow',
    };
  }
  if (route?.screen === 'privacy') {
    return {
      ...PAGE_SEO_COPY.privacy,
      canonical: `${SITE_ORIGIN}/privacy`,
      robots: 'index, follow',
    };
  }
  if (route?.screen === 'terms') {
    return {
      ...PAGE_SEO_COPY.terms,
      canonical: `${SITE_ORIGIN}/terms`,
      robots: 'index, follow',
    };
  }
  if (route?.screen === 'admin') {
    return {
      title: '404: This page could not be found',
      description: 'catch your ticket',
      canonical: `${SITE_ORIGIN}/admin`,
      robots: 'noindex, nofollow',
    };
  }
  if (route?.screen === 'ticket') {
    return {
      title: 'Available Ticket Details — catch your ticket',
      description:
        'View live spare ticket, cab seat, hotel transfer, or voucher availability and message the seller directly on WhatsApp.',
      canonical: `${SITE_ORIGIN}${canonicalPath}`,
      robots: 'index, follow',
    };
  }

  return {
    ...PAGE_SEO_COPY.home,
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
