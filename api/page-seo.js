import {
  SITE_ORIGIN,
  buildTicketPath,
  escapeXml,
} from '../src/utils/ticketSlug.js';
import { fetchAllLiveTicketsForSeo } from '../src/utils/seoSupabase.js';
import {
  HOST_SEO_COPY,
  PAGE_SEO_COPY,
  PLATFORM_FAQS,
  SEEKER_SEO_COPY,
} from '../src/utils/seoCatalog.js';

const MODE_LABELS = {
  train: 'Train Tickets',
  bus: 'Bus Tickets',
  cab: 'Shared Cabs & Carpools',
  movie: 'Movie & Cinema Screening Tickets',
  event: 'Concerts, Matches & Event Passes',
  hotel: 'Hotels, Resorts & Airbnb Transfers',
  voucher: 'Gift Vouchers, Coupons & Redeem Codes',
};

const VALID_MODES = Object.keys(MODE_LABELS);

function formatTicketLine(ticket) {
  const isRouteMode =
    ticket.mode === 'train' || ticket.mode === 'bus' || ticket.mode === 'cab';
  const place = isRouteMode
    ? `${ticket.origin} to ${ticket.destination}`
    : `${ticket.destination || ''}${ticket.origin ? `, ${ticket.origin}` : ''}`;
  const unit =
    ticket.mode === 'cab'
      ? 'seat'
      : ticket.mode === 'hotel'
        ? 'booking'
        : ticket.mode === 'voucher'
          ? 'voucher'
          : 'ticket';
  const fare = ticket.price ? `₹${ticket.price}${ticket.mode === 'hotel' ? '' : `/${unit}`}` : '';
  const dateLabel = ticket.journey_date || '';
  return { place, fare, dateLabel };
}

export default async function handler(req, res) {
  const rawPage = String(
    Array.isArray(req.query?.page) ? req.query.page[0] : req.query?.page || 'home',
  )
    .trim()
    .toLowerCase();
  const rawMode = String(
    Array.isArray(req.query?.mode) ? req.query.mode[0] : req.query?.mode || '',
  )
    .trim()
    .toLowerCase();

  const hasValidMode = VALID_MODES.includes(rawMode);
  const modeKey = hasValidMode ? rawMode : 'all';

  let copy = PAGE_SEO_COPY.home;
  let canonicalPath = '/';
  let breadcrumbItems = [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
  ];

  if (rawPage === 'choose') {
    copy = PAGE_SEO_COPY.choose;
    canonicalPath = '/choose';
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 2,
      name: 'Choose Seeker or Host',
      item: `${SITE_ORIGIN}/choose`,
    });
  } else if (rawPage === 'seeker') {
    copy = SEEKER_SEO_COPY[modeKey] || SEEKER_SEO_COPY.all;
    canonicalPath = hasValidMode ? `/seeker/${rawMode}` : '/seeker';
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 2,
      name: 'Browse Live Tickets',
      item: `${SITE_ORIGIN}/seeker`,
    });
    if (hasValidMode) {
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 3,
        name: MODE_LABELS[rawMode],
        item: `${SITE_ORIGIN}${canonicalPath}`,
      });
    }
  } else if (rawPage === 'host') {
    copy = HOST_SEO_COPY[modeKey] || HOST_SEO_COPY.all;
    canonicalPath = hasValidMode ? `/host/${rawMode}` : '/host';
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 2,
      name: 'Post or Sell Spare Ticket',
      item: `${SITE_ORIGIN}/host`,
    });
    if (hasValidMode) {
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 3,
        name: `Post ${MODE_LABELS[rawMode]}`,
        item: `${SITE_ORIGIN}${canonicalPath}`,
      });
    }
  }

  const canonicalUrl = `${SITE_ORIGIN}${canonicalPath}`;
  const allLiveTickets = await fetchAllLiveTicketsForSeo().catch(() => []);
  const relevantTickets = (
    hasValidMode
      ? allLiveTickets.filter((t) => String(t.mode || '').toLowerCase() === rawMode)
      : allLiveTickets
  ).slice(0, 40);

  const structuredGraph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        name: 'catch your ticket',
        alternateName: 'catchyourticket',
        url: `${SITE_ORIGIN}/`,
        logo: `${SITE_ORIGIN}/logo-512.png`,
      },
      {
        '@type': 'WebSite',
        name: 'catch your ticket',
        url: `${SITE_ORIGIN}/`,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbItems,
      },
      {
        '@type': 'FAQPage',
        mainEntity: PLATFORM_FAQS.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.a,
          },
        })),
      },
      ...(relevantTickets.length > 0
        ? [
            {
              '@type': 'ItemList',
              name: copy.heading || copy.title,
              itemListElement: relevantTickets.slice(0, 25).map((ticket, index) => {
                const { place, fare } = formatTicketLine(ticket);
                return {
                  '@type': 'ListItem',
                  position: index + 1,
                  url: `${SITE_ORIGIN}${buildTicketPath(ticket)}`,
                  name: `${ticket.service_name || ticket.mode} — ${place}${fare ? ` (${fare})` : ''}`,
                };
              }),
            },
          ]
        : []),
    ],
  };

  const browseLinks = VALID_MODES.map(
    (m) =>
      `<li><a href="${SITE_ORIGIN}/seeker/${m}">Browse ${escapeXml(MODE_LABELS[m])}</a></li>`,
  ).join('');

  const hostLinks = VALID_MODES.map(
    (m) =>
      `<li><a href="${SITE_ORIGIN}/host/${m}">Post / Sell ${escapeXml(MODE_LABELS[m])}</a></li>`,
  ).join('');

  const ticketItemsHtml =
    relevantTickets.length > 0
      ? `<ul>${relevantTickets
          .map((ticket) => {
            const href = `${SITE_ORIGIN}${buildTicketPath(ticket)}`;
            const { place, fare, dateLabel } = formatTicketLine(ticket);
            const label = `${ticket.service_name || ticket.mode} · ${place}${dateLabel ? ` · ${dateLabel}` : ''}${fare ? ` · ${fare}` : ''}`;
            return `<li><a href="${escapeXml(href)}">${escapeXml(label)}</a></li>`;
          })
          .join('')}</ul>`
      : `<p>Live tickets are updated continuously across India. <a href="${SITE_ORIGIN}/host">Post a spare ticket</a> or <a href="${SITE_ORIGIN}/seeker">browse all live categories</a>.</p>`;

  const faqHtml = PLATFORM_FAQS.map(
    (item) => `<article><h3>${escapeXml(item.q)}</h3><p>${escapeXml(item.a)}</p></article>`,
  ).join('');

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeXml(copy.title)}</title>
    <meta name="description" content="${escapeXml(copy.description)}" />
    ${copy.keywords ? `<meta name="keywords" content="${escapeXml(copy.keywords)}" />` : ''}
    <meta name="robots" content="index, follow" />
    <meta name="theme-color" content="#ffffff" />
    <link rel="icon" href="${SITE_ORIGIN}/favicon.ico" sizes="any" />
    <link rel="icon" type="image/png" sizes="48x48" href="${SITE_ORIGIN}/favicon-48x48.png" />
    <link rel="icon" type="image/png" sizes="96x96" href="${SITE_ORIGIN}/favicon-96x96.png" />
    <link rel="icon" type="image/png" sizes="192x192" href="${SITE_ORIGIN}/logo-192.png" />
    <link rel="apple-touch-icon" sizes="180x180" href="${SITE_ORIGIN}/apple-touch-icon.png" />
    <link rel="manifest" href="${SITE_ORIGIN}/site.webmanifest" />
    <link rel="canonical" href="${escapeXml(canonicalUrl)}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="catch your ticket" />
    <meta property="og:title" content="${escapeXml(copy.title)}" />
    <meta property="og:description" content="${escapeXml(copy.description)}" />
    <meta property="og:url" content="${escapeXml(canonicalUrl)}" />
    <meta property="og:image" content="${SITE_ORIGIN}/og-share.jpg?v=2" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1024" />
    <meta property="og:image:height" content="537" />
    <meta property="og:image:alt" content="catch your ticket — find or post spare train, bus, cab, movie, event, hotel &amp; voucher deals" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeXml(copy.title)}" />
    <meta name="twitter:description" content="${escapeXml(copy.description)}" />
    <meta name="twitter:image" content="${SITE_ORIGIN}/og-share.jpg?v=2" />
    <script type="application/ld+json">${JSON.stringify(structuredGraph)}</script>
  </head>
  <body>
    <main>
      <nav aria-label="Breadcrumb">
        <a href="${SITE_ORIGIN}/">Home</a> &rsaquo;
        <a href="${SITE_ORIGIN}/seeker">Browse Tickets</a> &rsaquo;
        <a href="${SITE_ORIGIN}/host">Post a Ticket</a>
      </nav>
      <h1>${escapeXml(copy.heading || copy.title)}</h1>
      <p>${escapeXml(copy.intro || copy.description)}</p>
      <section>
        <h2>Find Live Spare Tickets &amp; Deals Across India</h2>
        <ul>${browseLinks}</ul>
      </section>
      <section>
        <h2>Post or Sell Your Unused Ticket, Ride Seat, Stay, or Voucher</h2>
        <ul>${hostLinks}</ul>
      </section>
      <section>
        <h2>Live Available Listings</h2>
        ${ticketItemsHtml}
      </section>
      <section>
        <h2>Frequently Asked Questions</h2>
        ${faqHtml}
      </section>
      <footer>
        <p><a href="${SITE_ORIGIN}/choose">Start: Find or Host a Ticket</a> · <a href="${SITE_ORIGIN}/terms">Terms &amp; Conditions</a> · <a href="${SITE_ORIGIN}/privacy">Privacy Policy</a></p>
      </footer>
    </main>
  </body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader(
    'Cache-Control',
    'public, s-maxage=300, stale-while-revalidate=600',
  );
  return res.status(200).send(html);
}
