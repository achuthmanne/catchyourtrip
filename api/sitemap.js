import {
  SITE_ORIGIN,
  buildTicketPath,
  escapeXml,
} from '../src/utils/ticketSlug.js';
import {
  fetchAllLiveTicketsForSeo,
  getTodayIstIsoDate,
} from '../src/utils/seoSupabase.js';

const STATIC_URLS = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/seeker', changefreq: 'hourly', priority: '0.95' },
  { path: '/seeker/train', changefreq: 'hourly', priority: '0.9' },
  { path: '/seeker/bus', changefreq: 'hourly', priority: '0.9' },
  { path: '/seeker/cab', changefreq: 'hourly', priority: '0.9' },
  { path: '/seeker/movie', changefreq: 'hourly', priority: '0.9' },
  { path: '/seeker/event', changefreq: 'hourly', priority: '0.9' },
  { path: '/seeker/hotel', changefreq: 'hourly', priority: '0.9' },
  { path: '/seeker/voucher', changefreq: 'hourly', priority: '0.9' },
  { path: '/host', changefreq: 'weekly', priority: '0.8' },
  { path: '/host/train', changefreq: 'weekly', priority: '0.75' },
  { path: '/host/bus', changefreq: 'weekly', priority: '0.75' },
  { path: '/host/cab', changefreq: 'weekly', priority: '0.75' },
  { path: '/host/movie', changefreq: 'weekly', priority: '0.75' },
  { path: '/host/event', changefreq: 'weekly', priority: '0.75' },
  { path: '/host/hotel', changefreq: 'weekly', priority: '0.75' },
  { path: '/host/voucher', changefreq: 'weekly', priority: '0.75' },
  { path: '/choose', changefreq: 'weekly', priority: '0.7' },
  { path: '/privacy', changefreq: 'monthly', priority: '0.3' },
  { path: '/terms', changefreq: 'monthly', priority: '0.3' },
];

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).end('Method Not Allowed');
  }

  const today = getTodayIstIsoDate();
  const liveTickets = await fetchAllLiveTicketsForSeo().catch(() => []);

  const urlNodes = [
    ...STATIC_URLS.map((entry) => ({
      loc: `${SITE_ORIGIN}${entry.path}`,
      lastmod: today,
      changefreq: entry.changefreq,
      priority: entry.priority,
    })),
    ...liveTickets.map((ticket) => {
      const lastmod = ticket.created_at
        ? new Date(ticket.created_at).toISOString().slice(0, 10)
        : today;
      return {
        loc: `${SITE_ORIGIN}${buildTicketPath(ticket)}`,
        lastmod,
        changefreq: 'hourly',
        priority: '0.85',
      };
    }),
  ];

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urlNodes.map(
      (u) =>
        `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${escapeXml(u.lastmod)}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`,
    ),
    '</urlset>',
  ].join('\n');

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader(
    'Cache-Control',
    'public, s-maxage=300, stale-while-revalidate=600',
  );
  return res.status(200).send(xml);
}
