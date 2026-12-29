import {
  SITE_ORIGIN,
  buildTicketPath,
  escapeXml,
  extractTicketIdFromSlug,
} from '../src/utils/ticketSlug.js';
import { fetchSingleLiveTicketForSeo } from '../src/utils/seoSupabase.js';

function formatHumanDate(dateStr) {
  if (!dateStr) return '';
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function getUnit(mode) {
  if (mode === 'cab') return 'seat';
  if (mode === 'hotel') return 'booking';
  if (mode === 'voucher') return 'voucher';
  return 'ticket';
}

function getSeatDescLabel(mode) {
  if (mode === 'event') return 'Pass / Tier';
  if (mode === 'hotel') return 'Room / Stay';
  if (mode === 'voucher') return 'Voucher Type';
  return 'Class / Seat';
}

export default async function handler(req, res) {
  const rawSlug = Array.isArray(req.query?.slug)
    ? req.query.slug[0]
    : req.query?.slug || '';
  const ticketId = extractTicketIdFromSlug(rawSlug);
  const ticket = await fetchSingleLiveTicketForSeo(ticketId).catch(() => null);

  if (!ticket) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(404).send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Ticket Unavailable — catch your ticket</title>
    <meta name="description" content="This spare ticket listing has expired or was taken. Browse live train, bus, cab, movie, event, hotel, and voucher deals across India on catch your ticket." />
  </head>
  <body>
    <main>
      <h1>Ticket no longer available</h1>
      <p>This listing has expired or was taken. <a href="${SITE_ORIGIN}/seeker">Browse available tickets</a>.</p>
    </main>
  </body>
</html>`);
  }

  const unit = getUnit(ticket.mode);
  const showCount = ticket.mode !== 'hotel';
  const qty = Math.max(1, Number(ticket.ticket_count) || 1);
  const qtyText = qty === 1 ? `1 ${unit}` : `${qty} ${unit}s`;
  const humanDate = formatHumanDate(ticket.journey_date);
  const canonicalUrl = `${SITE_ORIGIN}${buildTicketPath(ticket)}`;
  const priceText = ticket.price
    ? `₹${ticket.price}${showCount ? `/${unit}` : ''}`
    : '';
  const modeLabel = ticket.mode ? ticket.mode.toUpperCase() : 'TICKET';

  const isRouteMode =
    ticket.mode === 'train' || ticket.mode === 'bus' || ticket.mode === 'cab';
  const titlePlace = isRouteMode
    ? `${ticket.origin} to ${ticket.destination}`
    : `${ticket.destination}, ${ticket.origin}`;
  const descPlace = isRouteMode
    ? `from ${ticket.origin} to ${ticket.destination}`
    : `at ${ticket.destination}, ${ticket.origin}`;

  const showSeatClass =
    ticket.mode !== 'cab' && ticket.mode !== 'movie';
  const seatDescLabel = getSeatDescLabel(ticket.mode);
  const title = `${ticket.service_name} · ${titlePlace} (${humanDate}) ${priceText ? `— ${priceText} ` : ''}| catch your ticket`;
  const description = `${
    showCount ? `${qtyText} available` : 'Available'
  } (${modeLabel}) ${descPlace} on ${humanDate}${ticket.departure_time ? ` at ${ticket.departure_time}` : ''}${priceText ? ` at ${priceText}` : ''}.${showSeatClass ? ` ${seatDescLabel}: ${ticket.seat_class || 'Standard'}.` : ''} Connect directly on WhatsApp via catch your ticket.`;

  const validFromDate = ticket.created_at
    ? new Date(ticket.created_at)
    : new Date();
  const validFromIso = Number.isNaN(validFromDate.getTime())
    ? new Date().toISOString()
    : validFromDate.toISOString();

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name: `${ticket.service_name} (${titlePlace})`,
        description,
        category: ticket.mode,
        sku: ticket.id,
        brand: {
          '@type': 'Brand',
          name: 'catch your ticket',
        },
        image: `${SITE_ORIGIN}/og-share.jpg?v=2`,
        url: canonicalUrl,
        offers: {
          '@type': 'Offer',
          url: canonicalUrl,
          priceCurrency: 'INR',
          price: Number(ticket.price) || 0,
          availability: 'https://schema.org/InStock',
          validFrom: validFromIso,
          validThrough: ticket.journey_date,
          priceValidUntil: ticket.journey_date,
          hasMerchantReturnPolicy: {
            '@type': 'MerchantReturnPolicy',
            applicableCountry: 'IN',
            returnPolicyCategory:
              'https://schema.org/MerchantReturnNotPermitted',
          },
          shippingDetails: {
            '@type': 'OfferShippingDetails',
            shippingRate: {
              '@type': 'MonetaryAmount',
              value: 0,
              currency: 'INR',
            },
            shippingDestination: {
              '@type': 'DefinedRegion',
              addressCountry: 'IN',
            },
            deliveryTime: {
              '@type': 'ShippingDeliveryTime',
              handlingTime: {
                '@type': 'QuantitativeValue',
                minValue: 0,
                maxValue: 0,
                unitCode: 'DAY',
              },
              transitTime: {
                '@type': 'QuantitativeValue',
                minValue: 0,
                maxValue: 0,
                unitCode: 'DAY',
              },
            },
          },
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
          {
            '@type': 'ListItem',
            position: 2,
            name: `Browse ${ticket.mode}`,
            item: `${SITE_ORIGIN}/seeker/${ticket.mode}`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: ticket.service_name || 'Listing',
            item: canonicalUrl,
          },
        ],
      },
    ],
  };

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeXml(title)}</title>
    <meta name="description" content="${escapeXml(description)}" />
    <meta name="keywords" content="${escapeXml(`${ticket.mode} ticket, ${ticket.service_name}, ${ticket.origin}, ${ticket.destination}, spare ticket india, catch your ticket`)}" />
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
    <meta property="og:title" content="${escapeXml(title)}" />
    <meta property="og:description" content="${escapeXml(description)}" />
    <meta property="og:url" content="${escapeXml(canonicalUrl)}" />
    <meta property="og:image" content="${SITE_ORIGIN}/og-share.jpg?v=2" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1024" />
    <meta property="og:image:height" content="537" />
    <meta property="og:image:alt" content="catch your ticket — find or post spare train, bus, cab, movie, event, hotel &amp; voucher deals" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeXml(title)}" />
    <meta name="twitter:description" content="${escapeXml(description)}" />
    <meta name="twitter:image" content="${SITE_ORIGIN}/og-share.jpg?v=2" />
    <script type="application/ld+json">${JSON.stringify(structuredData)}</script>
  </head>
  <body>
    <main>
      <nav aria-label="Breadcrumb">
        <a href="${SITE_ORIGIN}/">Home</a> &rsaquo;
        <a href="${SITE_ORIGIN}/seeker/${escapeXml(ticket.mode)}">Browse all ${escapeXml(ticket.mode)} listings</a> &rsaquo;
        <span>${escapeXml(ticket.service_name)}</span>
      </nav>
      <h1>${escapeXml(ticket.service_name)}</h1>
      <p>${escapeXml(titlePlace)}</p>
      <ul>
        <li>Category: ${escapeXml(ticket.mode)}</li>
        <li>${ticket.mode === 'voucher' ? 'Valid till' : 'Date'}: ${escapeXml(humanDate)}</li>
        ${ticket.mode !== 'voucher' && ticket.departure_time ? `<li>Time: ${escapeXml(ticket.departure_time)}</li>` : ''}
        ${showCount ? `<li>Available: ${escapeXml(qtyText)}</li>` : ''}
        ${showSeatClass ? `<li>${seatDescLabel}: ${escapeXml(ticket.seat_class || 'Standard')}</li>` : ''}
        ${priceText ? `<li>Fare: ${escapeXml(priceText)}</li>` : ''}
        ${ticket.whatsapp_verified ? '<li>Seller WhatsApp Verified</li>' : ''}
      </ul>
      ${ticket.notes ? `<p>Notes: ${escapeXml(ticket.notes)}</p>` : ''}
      <p><a href="${escapeXml(canonicalUrl)}">Open listing &amp; message seller on WhatsApp</a></p>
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
