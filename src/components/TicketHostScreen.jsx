import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Flag,
  Pencil,
  RefreshCw,
  ShieldCheck,
  ThumbsUp,
} from 'lucide-react';
import AppNavbar from './AppNavbar';
import EditTicketModal from './EditTicketModal';
import HostAuthModal from './HostAuthModal';
import HostTermsModal from './HostTermsModal';
import SharpArrow from './SharpArrow';
import VerifiedSellerBadge from './VerifiedSellerBadge';
import DiscountBadge from './DiscountBadge';
import { TravelModeIllustration } from './TravelModeIcon';
import {
  fetchTrainRouteStops,
  findTrainByNumber,
  searchStations,
  searchTrains,
} from '../utils/railwayLookup';
import {
  addTicket,
  deleteTicket,
  loadHostTickets,
  updateTicketAvailability,
} from '../data/ticketsStore';
import {
  checkHostTermsAccepted,
  recordHostTermsAcceptance,
} from '../data/authStore';
import {
  loadActiveUrgentRequests,
} from '../data/urgentRequestsStore';
import { sendUnverifiedWhatsAppAlert } from '../data/emailStore';
import {
  checkWhatsAppVerificationStatus,
  startWhatsAppVerification,
} from '../data/whatsappVerifyStore';
import {
  doesTicketMatchUrgentRequest,
  getRouteCardLabels,
  isSwappableRouteMode,
} from '../utils/routeMatcher';
import {
  formatTicketCount,
  getDefaultSeatClass,
  getFareLabel,
  getFarePerSuffix,
  getScheduleLabels,
  getSeatClassLabel,
  getTicketPricing,
  getUnitLabel,
  getWhatsAppSeatLabel,
  showsSeatClass,
  showsTicketCount,
  showsTimeField,
} from '../utils/pricing';
import {
  formatSeatPrefBadge,
  getSeatPrefFieldLabel,
} from '../utils/whatsappLinks';
import {
  buildShortTicketUrl,
  buildTicketAbsoluteUrl,
} from '../utils/ticketSlug';
import { formatDisplayTime } from '../utils/timeFormat';
import { hasScheduledTimePassedToday } from '../utils/expiry';
import {
  getActiveTrainTicketCount,
  getTodayIsoDate,
  MAX_TRAIN_TICKETS_PER_ACCOUNT,
  validateListingPolicy,
} from '../utils/trainLimits';
import './TicketHostScreen.css';

const HOST_MODES = ['train', 'bus', 'cab', 'movie', 'event', 'hotel', 'voucher'];

const MODE_LABELS = {
  train: {
    tabLabel: 'trains',
    heroLead: 'host your',
    heroAccent: 'spare ticket',
    heroSubtitle: 'enter your journey details cleanly below to list your train ticket.',
    fromLabel: 'from',
    toLabel: 'to',
    serviceLabel: 'train name',
    servicePlaceholder: 'auto-filled from train number',
    fromPlaceholder: 'search station (e.g. NDLS, PGW)',
    toPlaceholder: 'search station (e.g. MMCT, HWH)',
    classPlaceholder: 'e.g. 3A · Side Lower',
    notesPlaceholder: 'e.g. any extra details (berth preference, swap/alert note)',
    quickClasses: ['1A', '2A', '3A', '3E', 'SL', 'CC', '2S'],
  },
  bus: {
    tabLabel: 'buses',
    heroLead: 'host your',
    heroAccent: 'spare ticket',
    heroSubtitle: 'enter your journey details cleanly below to list your bus ticket.',
    fromLabel: 'from',
    toLabel: 'to',
    serviceLabel: 'bus operator & coach',
    servicePlaceholder: 'e.g. ZingBus / Volvo AC Sleeper',
    fromPlaceholder: 'e.g. Hyderabad, Jalandhar',
    toPlaceholder: 'e.g. Bengaluru, New Delhi',
    classPlaceholder: 'e.g. AC Sleeper · L12',
    notesPlaceholder: 'e.g. any extra details (pickup landmark, luggage, m-ticket)',
    quickClasses: ['AC Sleeper', 'Non-AC Sleeper', 'Volvo', 'AC Seater', 'Semi-Sleeper'],
  },
  cab: {
    tabLabel: 'cabs',
    heroLead: 'share your',
    heroAccent: 'cab seat',
    heroSubtitle: 'enter your pickup & drop details below to share your ride.',
    fromLabel: 'pickup',
    toLabel: 'drop',
    serviceLabel: 'cab, carpool or tempo traveller',
    servicePlaceholder: 'e.g. Maruti Dzire AC, Innova / Carpool',
    serviceHelper:
      'list shared cabs, personal carpool seats, airport drops, or spare seats in group trips (suv / tempo traveller) anywhere across india.',
    fromPlaceholder: 'e.g. Delhi / Connaught Place',
    toPlaceholder: 'e.g. Jaipur / IGI Airport T3',
    classPlaceholder: 'e.g. Back Window · AC Shared',
    notesPlaceholder: 'e.g. luggage space, split toll charges, pickup landmark',
    quickClasses: ['Front Seat', 'Back Window', 'Back Seat', 'Shared Cab', 'Full Cab'],
  },
  movie: {
    tabLabel: 'movies',
    heroLead: 'list your',
    heroAccent: 'movie ticket',
    heroSubtitle: 'enter your show & theatre details below to pass on your ticket.',
    fromLabel: 'city / area',
    toLabel: 'theatre / mall / screen',
    serviceLabel: 'movie, fan show, screening or theatre show',
    servicePlaceholder: 'e.g. Pushpa 2 2D, FDFS Fan Show',
    serviceHelper:
      'list regular shows, FDFS / fan club shows, re-releases, live match screenings, theatre plays, or special cinema passes.',
    fromPlaceholder: 'e.g. Hyderabad, Delhi, Bengaluru',
    toPlaceholder: 'e.g. PVR, INOX, Cinepolis, Auditorium',
    classPlaceholder: 'e.g. Recliner · G12, G13',
    notesPlaceholder: 'e.g. seat numbers, QR / M-ticket transfer ready',
    originalPricePlaceholder: 'e.g. 450',
    pricePlaceholder: 'e.g. 320',
    quickClasses: ['Classic', 'Prime', 'Recliner', 'IMAX', '4DX'],
  },
  event: {
    tabLabel: 'events',
    heroLead: 'list your',
    heroAccent: 'event pass',
    heroSubtitle: 'enter your event & venue details below to share your pass.',
    fromLabel: 'city / area',
    toLabel: 'venue / arena / hall',
    serviceLabel: 'event, concert, match, workshop, summit or live pass',
    servicePlaceholder: 'e.g. Concert, IPL Match, Tech Fest, Meet',
    serviceHelper:
      'post any valid ticketed pass — concerts, sports matches, educational workshops, community meets, fests, or public summits.',
    fromPlaceholder: 'e.g. Chandigarh, Delhi NCR, Mumbai',
    toPlaceholder: 'e.g. Stadium, Arena, Expo Hall',
    classPlaceholder: 'e.g. VIP Pass, Fan Pit, Delegate',
    notesPlaceholder: 'e.g. QR / wristband pickup, pass transfer info',
    quickClasses: ['General', 'VIP Pass', 'Fan Pit', 'Delegate Pass', 'Student Pass'],
  },
  hotel: {
    tabLabel: 'hotels',
    heroLead: 'transfer your',
    heroAccent: 'hotel stay',
    heroSubtitle: 'enter your stay & check-in details below to list your booking.',
    fromLabel: 'city / location',
    toLabel: 'property / area',
    serviceLabel: 'hotel, resort, villa or airbnb booking',
    servicePlaceholder: 'e.g. Treebo Room, Goa Villa, Airbnb',
    serviceHelper:
      'transfer prepaid or non-refundable hotel rooms, resorts, villas, Airbnbs, or camp stay bookings.',
    fromPlaceholder: 'e.g. Manali, Goa, Shimla, Delhi',
    toPlaceholder: 'e.g. Old Manali, Baga Beach, Mall Road',
    classPlaceholder: 'e.g. Deluxe Room · 2 Adults (2 Nights)',
    notesPlaceholder: 'e.g. check-out date, max guests, ID transfer',
    originalPricePlaceholder: 'e.g. 2800',
    pricePlaceholder: 'e.g. 1800',
    quickClasses: ['Standard Room', 'Deluxe Room', 'Suite', 'Private Villa', 'Homestay / Camp'],
  },
  voucher: {
    tabLabel: 'vouchers',
    heroLead: 'list your',
    heroAccent: 'unused voucher',
    heroSubtitle: 'enter your voucher, coupon, or redeem code details below.',
    fromLabel: 'brand / platform',
    toLabel: 'valid where / online',
    serviceLabel: 'voucher, gift card, coupon, game code or deal pass',
    servicePlaceholder: 'e.g. Amazon ₹500, BookMyShow, Play Code',
    serviceHelper:
      'post unused gift cards, movie/dining coupons, lounge/deal passes, or official game redeem codes (no account/ID selling).',
    fromPlaceholder: 'e.g. BookMyShow, Amazon, Google Play',
    toPlaceholder: 'e.g. Pan-India Online, PVR / INOX',
    classPlaceholder: 'e.g. Gift Card, BOGO, Redeem Code',
    notesPlaceholder: 'e.g. expiry terms, min order, instant WhatsApp code',
    originalPricePlaceholder: 'e.g. 500',
    pricePlaceholder: 'e.g. 380',
    quickClasses: [
      'Brand Gift Card',
      'Movie / Dining',
      'Game Redeem Code',
      'Travel / Lounge',
      'Discount Coupon',
    ],
  },
};

const SEAT_PREF_LABELS = {
  any: 'anyone',
  female: 'female only',
  male: 'male only',
};

function formatDisplayDate(dateStr) {
  if (!dateStr) return '—';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function buildWhatsAppShareText(ticket) {
  const modeTitle = ticket.mode.toUpperCase();
  const timingLine = ticket.departureTime
    ? `Time: ${formatDisplayTime(ticket.departureTime)}`
    : null;
  const pricing = getTicketPricing(ticket);
  const unitLabel = getUnitLabel(ticket.mode);
  const hasQty = showsTicketCount(ticket.mode);
  const fareSuffix = hasQty ? ` / ${unitLabel}` : '';
  const routeLabels = getRouteCardLabels(ticket.mode);
  const fromCap = routeLabels.waFrom;
  const toCap = routeLabels.waTo;
  const priceLine = pricing.sellingPrice
    ? `Fare: ₹${pricing.sellingPrice}${fareSuffix}${
        pricing.hasDiscount
          ? ` (Original ₹${pricing.originalPrice}, ${pricing.discountPercent}% off)`
          : ''
      }`
    : null;

  const seatPrefBadge = formatSeatPrefBadge(ticket.seatPreference, ticket.mode);

  return [
    `${modeTitle} ${unitLabel.toUpperCase()} AVAILABLE${
      hasQty ? ` (${formatTicketCount(pricing.ticketCount, ticket.mode)})` : ''
    }`,
    ticket.serviceName ? `Service: ${ticket.serviceName}` : null,
    ticket.boardingPoint
      ? `${fromCap}: ${ticket.from} (Boarding: ${ticket.boardingPoint})`
      : `${fromCap}: ${ticket.from}`,
    ticket.droppingPoint
      ? `${toCap}: ${ticket.to} (Dropping: ${ticket.droppingPoint})`
      : `${toCap}: ${ticket.to}`,
    `${ticket.mode === 'voucher' ? 'Valid till' : 'Date'}: ${formatDisplayDate(ticket.date)}`,
    showsTimeField(ticket.mode) ? timingLine : null,
    showsSeatClass(ticket.mode) && ticket.seatClass
      ? `${getWhatsAppSeatLabel(ticket.mode)}: ${ticket.seatClass}`
      : null,
    seatPrefBadge
      ? `${ticket.mode === 'hotel' ? 'Guests' : 'Seat For'}: ${seatPrefBadge}`
      : null,
    ticket.mode === 'train' && ticket.status ? `Status: ${ticket.status}` : null,
    priceLine,
    ticket.notes ? `Notes: ${ticket.notes}` : null,
    ticket.phone ? `WhatsApp: +91 ${ticket.phone}` : null,
    ticket.id ? `Link: ${buildTicketAbsoluteUrl(ticket)}` : null,
    '',
    'Shared via catch your ticket',
  ]
    .filter(Boolean)
    .join('\n');
}

function createInitialForm(currentUser, initialMode = 'train') {
  return {
    mode: initialMode || 'train',
    trainNumber: '',
    serviceName: '',
    from: '',
    to: '',
    boardingPoint: '',
    droppingPoint: '',
    date: '',
    departureTime: '',
    seatClass: '',
    seatPreference: 'any',
    status: 'Confirmed',
    originalPrice: '',
    price: '',
    ticketCount: 1,
    phone: currentUser?.phone || '',
    notes: '',
  };
}

function buildHostToSeekerWhatsAppHref(req, ticket) {
  const servicePart = ticket?.serviceName ? ` (${ticket.serviceName})` : '';
  const pricing = getTicketPricing(ticket);
  const unitLabel = getUnitLabel(ticket?.mode);
  const hasQty = showsTicketCount(ticket?.mode);
  const farePart = pricing.sellingPrice
    ? `Fare: ₹${pricing.sellingPrice}${hasQty ? ` / ${unitLabel}` : ''}${
        pricing.hasDiscount
          ? ` (Original ₹${pricing.originalPrice}, ${pricing.discountPercent}% off)`
          : ''
      }`
    : '';
  const text = [
    `Hi ${req.requesterName || ''}!`,
    `I saw your urgent ticket request on catch your ticket for ${req.from} → ${req.to} on ${formatDisplayDate(req.date)}.`,
    ticket?.from && ticket?.to
      ? `I have ${
          hasQty
            ? formatTicketCount(pricing.ticketCount, ticket?.mode)
            : `a ${ticket.mode || ''} ${unitLabel}`
        } (${ticket.mode || ''}${servicePart}): ${ticket.from} → ${ticket.to}.`
      : null,
    farePart || null,
    '',
    'Still need it?',
    ticket?.id ? '' : null,
    ticket?.id ? buildShortTicketUrl(ticket) : null,
  ]
    .filter((line) => line !== null)
    .join('\n');

  return `https://wa.me/91${req.phone}?text=${encodeURIComponent(text)}`;
}

function HostFareSummary({ ticket }) {
  const { sellingPrice, originalPrice, hasDiscount } = getTicketPricing(ticket);

  if (!sellingPrice) {
    return <p className="bp-val bp-fare">—</p>;
  }

  const fareSuffix = getFarePerSuffix(ticket?.mode);

  return (
    <div className="bp-fare-block">
      <p className="bp-val bp-fare">
        <span className="bp-selling-price">₹{sellingPrice}</span>
        {hasDiscount ? (
          <span className="bp-original-strike">₹{originalPrice}</span>
        ) : null}
        {fareSuffix ? (
          <span className="bp-per-ticket">{fareSuffix}</span>
        ) : null}
      </p>
    </div>
  );
}

function HostRouteBox({ ticket }) {
  if (!isSwappableRouteMode(ticket.mode)) {
    return null;
  }

  const labels = getRouteCardLabels(ticket.mode);

  return (
    <div className="bp-route-box">
      <div className="bp-city">
        <span className="bp-label">{labels.from}</span>
        <strong className="bp-city-name">{ticket.from}</strong>
        {ticket.boardingPoint ? (
          <span className="bp-city-point">boarding · {ticket.boardingPoint}</span>
        ) : null}
      </div>
      <span className="bp-arrow" aria-hidden="true">
        <SharpArrow className="bp-arrow-icon" />
      </span>
      <div className="bp-city bp-city-right">
        <span className="bp-label">{labels.to}</span>
        <strong className="bp-city-name">{ticket.to}</strong>
        {ticket.droppingPoint ? (
          <span className="bp-city-point">dropping · {ticket.droppingPoint}</span>
        ) : null}
      </div>
    </div>
  );
}

function HostDetailsGrid({ ticket, currentUser }) {
  const isRoute = isSwappableRouteMode(ticket.mode);
  const showSeatClass = showsSeatClass(ticket.mode);
  const showCount = showsTicketCount(ticket.mode);
  const showTime = showsTimeField(ticket.mode);
  const seatPref = formatSeatPrefBadge(ticket.seatPreference, ticket.mode);
  const seatPrefLabel = getSeatPrefFieldLabel(ticket.mode);
  const routeLabels = getRouteCardLabels(ticket.mode);
  const scheduleLabels = getScheduleLabels(ticket.mode);
  const fareLabel = getFareLabel(ticket.mode);

  return (
    <div className="bp-details-grid">
      {!isRoute ? (
        <>
          <div>
            <span className="bp-label">{routeLabels.from}</span>
            <p className="bp-val">{ticket.from}</p>
          </div>
          <div>
            <span className="bp-label">{routeLabels.to}</span>
            <p className="bp-val">{ticket.to}</p>
          </div>
        </>
      ) : null}
      <div>
        <span className="bp-label">{scheduleLabels.dateLabel}</span>
        <p className="bp-val">{formatDisplayDate(ticket.date)}</p>
      </div>
      {showTime ? (
        <div>
          <span className="bp-label">{scheduleLabels.timeLabel}</span>
          <p className="bp-val">{formatDisplayTime(ticket.departureTime)}</p>
        </div>
      ) : null}
      {ticket.mode === 'train' ? (
        <>
          <div>
            <span className="bp-label">ticket status</span>
            <p className="bp-val">{ticket.status}</p>
          </div>
          <div>
            <span className="bp-label">tickets available</span>
            <p className="bp-val">
              {formatTicketCount(ticket.ticketCount, ticket.mode)}
            </p>
          </div>
          <div>
            <span className="bp-label">{getSeatClassLabel(ticket.mode)}</span>
            <p className="bp-val">{ticket.seatClass}</p>
          </div>
          <div>
            <span className="bp-label">{fareLabel}</span>
            <HostFareSummary ticket={ticket} />
          </div>
          <TicketWhatsAppStatus ticket={ticket} currentUser={currentUser} fullWidth />
        </>
      ) : !showTime ? (
        <>
          <div>
            <span className="bp-label">{getUnitLabel(ticket.mode)}s available</span>
            <p className="bp-val">
              {formatTicketCount(ticket.ticketCount, ticket.mode)}
            </p>
          </div>
          <div>
            <span className="bp-label">{getSeatClassLabel(ticket.mode)}</span>
            <p className="bp-val">{ticket.seatClass}</p>
          </div>
          <div>
            <span className="bp-label">{fareLabel}</span>
            <HostFareSummary ticket={ticket} />
          </div>
          <TicketWhatsAppStatus ticket={ticket} currentUser={currentUser} fullWidth />
        </>
      ) : !showCount ? (
        <>
          <div>
            <span className="bp-label">{getSeatClassLabel(ticket.mode)}</span>
            <p className="bp-val">{ticket.seatClass}</p>
          </div>
          <div>
            <span className="bp-label">{fareLabel}</span>
            <HostFareSummary ticket={ticket} />
          </div>
          <TicketWhatsAppStatus ticket={ticket} currentUser={currentUser} fullWidth />
        </>
      ) : !showSeatClass ? (
        <>
          <div>
            <span className="bp-label">{getUnitLabel(ticket.mode)}s available</span>
            <p className="bp-val">
              {formatTicketCount(ticket.ticketCount, ticket.mode)}
            </p>
          </div>
          <div>
            <span className="bp-label">{fareLabel}</span>
            <HostFareSummary ticket={ticket} />
          </div>
          {seatPref ? (
            <>
              <div>
                <span className="bp-label">{seatPrefLabel}</span>
                <p className="bp-val">{seatPref}</p>
              </div>
              <TicketWhatsAppStatus ticket={ticket} currentUser={currentUser} />
            </>
          ) : (
            <TicketWhatsAppStatus ticket={ticket} currentUser={currentUser} fullWidth />
          )}
        </>
      ) : seatPref ? (
        <>
          <div>
            <span className="bp-label">{getUnitLabel(ticket.mode)}s available</span>
            <p className="bp-val">
              {formatTicketCount(ticket.ticketCount, ticket.mode)}
            </p>
          </div>
          <div>
            <span className="bp-label">{getSeatClassLabel(ticket.mode)}</span>
            <p className="bp-val">{ticket.seatClass}</p>
          </div>
          <div>
            <span className="bp-label">{seatPrefLabel}</span>
            <p className="bp-val">{seatPref}</p>
          </div>
          <div>
            <span className="bp-label">{fareLabel}</span>
            <HostFareSummary ticket={ticket} />
          </div>
          <TicketWhatsAppStatus ticket={ticket} currentUser={currentUser} fullWidth />
        </>
      ) : (
        <>
          <div>
            <span className="bp-label">{getUnitLabel(ticket.mode)}s available</span>
            <p className="bp-val">
              {formatTicketCount(ticket.ticketCount, ticket.mode)}
            </p>
          </div>
          <TicketWhatsAppStatus ticket={ticket} currentUser={currentUser} />
          <div>
            <span className="bp-label">{getSeatClassLabel(ticket.mode)}</span>
            <p className="bp-val">{ticket.seatClass}</p>
          </div>
          <div>
            <span className="bp-label">{fareLabel}</span>
            <HostFareSummary ticket={ticket} />
          </div>
        </>
      )}
    </div>
  );
}

function TicketTopBadges({ ticket }) {
  const { hasDiscount, savings, discountPercent } = getTicketPricing(ticket);

  return (
    <div className="my-ticket-badges">
      <span className="bp-mode-pill">{ticket.mode}</span>
      {hasDiscount ? (
        <DiscountBadge
          savings={savings}
          discountPercent={discountPercent}
        />
      ) : null}
    </div>
  );
}

function UrgentMatchSuggestions({ matches, ticketContext }) {
  if (!matches || matches.length === 0) return null;

  return (
    <div
      className="urgent-match-box"
      role="region"
      aria-label="Matching urgent ticket requests"
    >
      <div className="urgent-match-head">
        <span className="urgent-match-badge">
          {matches.length}{' '}
          {matches.length === 1 ? 'urgent request matches' : 'urgent requests match'}
        </span>
        <span className="urgent-match-sub">
          travelers actively looking for this route & date
        </span>
      </div>

      <div className="urgent-match-list">
        {matches.map((req) => (
          <div key={req.id} className="urgent-match-row">
            <div className="urgent-match-info">
              <strong className="urgent-match-route">
                <span>{req.from}</span>
                <SharpArrow className="urgent-match-arrow" />
                <span>{req.to}</span>
              </strong>
              <span className="urgent-match-meta">
                {req.requesterName} · {req.mode || 'train'} · {formatDisplayDate(req.date)}
                {req.matchType === 'via' ? ' · via stop match' : ''}
              </span>
            </div>
            <a
              href={buildHostToSeekerWhatsAppHref(req, ticketContext)}
              target="_blank"
              rel="noreferrer"
              className="urgent-match-wa"
            >
              <span>message on whatsapp</span>
              <SharpArrow className="urgent-match-cta-arrow" />
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}

const HOST_DRAFT_KEY = 'cyt_host_draft_v1';

function loadSavedHostDraft() {
  try {
    const raw = sessionStorage.getItem(HOST_DRAFT_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(HOST_DRAFT_KEY);
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function saveHostDraft(draft) {
  try {
    sessionStorage.setItem(HOST_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage errors
  }
}

function isTicketPhoneVerified(ticketPhone, user) {
  const cleanTicketPhone = String(ticketPhone || '').trim();
  if (!cleanTicketPhone || !user) return false;
  if (
    Array.isArray(user.verifiedPhones) &&
    user.verifiedPhones.includes(cleanTicketPhone)
  ) {
    return true;
  }
  const cleanUserPhone = String(user.phone || '').trim();
  return (
    Boolean(user.whatsappVerified) &&
    Boolean(cleanUserPhone) &&
    cleanTicketPhone === cleanUserPhone
  );
}

function VerifySellerCard({
  phone,
  isVerified,
  hasDifferentVerifiedNumber = false,
  currentUser,
  expanded,
  onToggle,
  onRequireAuth,
  onVerified,
}) {
  const cleanPhone = String(phone || '').trim();
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorState, setErrorState] = useState(null);
  const [challengeState, setChallengeState] = useState(null);

  const challenge =
    challengeState?.phone === cleanPhone ? challengeState.data : null;
  const errorMsg =
    errorState?.phone === cleanPhone ? errorState.message : '';

  useEffect(() => {
    if (isVerified || !challenge?.code || !currentUser?.id) {
      return undefined;
    }

    let cancelled = false;
    let inFlight = false;

    const runCheck = async () => {
      if (cancelled || inFlight) return;
      inFlight = true;
      try {
        const status = await checkWhatsAppVerificationStatus(cleanPhone);
        if (!cancelled && status?.verified) {
          setErrorState(null);
          onVerified?.(cleanPhone, status);
        }
      } finally {
        inFlight = false;
      }
    };

    const handleReturnToTab = () => {
      if (document.visibilityState === 'visible') {
        void runCheck();
      }
    };

    const intervalId = setInterval(() => {
      if (expanded && document.visibilityState === 'visible') {
        void runCheck();
      }
    }, 2000);

    window.addEventListener('focus', runCheck);
    document.addEventListener('visibilitychange', handleReturnToTab);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
      window.removeEventListener('focus', runCheck);
      document.removeEventListener('visibilitychange', handleReturnToTab);
    };
  }, [expanded, isVerified, challenge?.code, currentUser?.id, cleanPhone, onVerified]);

  if (!/^[6-9]\d{9}$/.test(cleanPhone)) return null;

  const handleActionClick = async () => {
    if (!currentUser?.id) {
      onRequireAuth?.();
      return;
    }

    if (expanded && (challenge || errorMsg)) {
      onToggle();
      return;
    }

    setErrorState(null);
    setLoading(true);
    const res = await startWhatsAppVerification(cleanPhone);
    setLoading(false);

    if (res?.needsAuth) {
      onRequireAuth?.();
      return;
    }

    if (res?.alreadyVerified) {
      onVerified?.(cleanPhone, res);
      return;
    }

    if (!res?.ok) {
      setErrorState({
        phone: cleanPhone,
        isInfo: Boolean(res?.notConfigured),
        message: res?.notConfigured
          ? 'whatsapp verification is rolling out shortly — once enabled, verifying +91 ' +
            cleanPhone +
            ' will unlock your Verified Seller badge.'
          : res?.error || 'Could not start verification right now.',
      });
      if (!expanded) onToggle();
      return;
    }

    setChallengeState({ phone: cleanPhone, data: res });
    if (!expanded) onToggle();
  };

  const handleManualCheck = async () => {
    setChecking(true);
    const status = await checkWhatsAppVerificationStatus(cleanPhone);
    setChecking(false);
    if (status?.verified) {
      onVerified?.(cleanPhone, status);
    } else {
      setErrorState({
        phone: cleanPhone,
        message:
          'Not received yet — make sure you tapped Send in WhatsApp from +91 ' +
          cleanPhone +
          '.',
      });
    }
  };

  const handleCopyCode = async () => {
    if (!challenge?.messageText) return;
    try {
      await navigator.clipboard.writeText(challenge.messageText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className={`verify-seller-card ${isVerified ? 'is-verified' : ''}`}>
      <div className="verify-seller-row">
        <div className="verify-seller-left">
          <span className="verify-seller-icon" aria-hidden="true">
            <ShieldCheck size={18} strokeWidth={2} />
          </span>
          <div className="verify-seller-copy">
            <p className="verify-seller-title">
              {isVerified
                ? 'verified seller badge active'
                : hasDifferentVerifiedNumber
                  ? 'verify new number to keep verified seller badge'
                  : 'verify your number to get verified seller badge'}
            </p>
            <p className="verify-seller-sub">
              {isVerified
                ? `+91 ${cleanPhone} is verified — seekers will see your trusted badge.`
                : `confirm +91 ${cleanPhone} via WhatsApp in 1 tap so seekers trust your listing faster.`}
            </p>
          </div>
        </div>

        {!isVerified ? (
          <button
            type="button"
            className={`verify-seller-btn ${
              expanded && (challenge || errorMsg) ? 'is-hide' : ''
            }`}
            onClick={handleActionClick}
            disabled={loading}
          >
            {loading
              ? 'starting...'
              : expanded && (challenge || errorMsg)
                ? 'hide'
                : 'verify number'}
          </button>
        ) : null}
      </div>

      {expanded && !isVerified ? (
        <div className="verify-wa-panel">
          {challenge?.waLink ? (
            <>
              <div className="verify-wa-actions">
                <a
                  href={challenge.waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="verify-wa-open-btn"
                >
                  <span>verify on whatsapp</span>
                  <SharpArrow className="verify-wa-arrow" />
                </a>

                <button
                  type="button"
                  className="verify-wa-code-btn"
                  onClick={handleCopyCode}
                  title="Copy verification message"
                >
                  <code>{challenge.messageText}</code>
                  <span className="verify-wa-copy-label">
                    {copied ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copied ? 'copied' : 'copy'}</span>
                  </span>
                </button>
              </div>

              <div className="verify-wa-status-bar">
                <span className="verify-wa-waiting">
                  tap <strong>Send</strong> in WhatsApp from{' '}
                  <strong>+91 {cleanPhone}</strong> — badge activates
                  automatically.
                </span>
                <button
                  type="button"
                  className="verify-wa-check-btn"
                  onClick={handleManualCheck}
                  disabled={checking}
                  title="Optional fallback if auto-update is delayed"
                >
                  <RefreshCw size={12} className={checking ? 'is-spinning' : ''} />
                  <span>{checking ? 'checking...' : 'check now'}</span>
                </button>
              </div>
            </>
          ) : null}

          {errorMsg ? (
            <p
              className={
                errorState?.isInfo
                  ? 'verify-seller-hint is-info'
                  : 'verify-seller-hint'
              }
            >
              {errorMsg}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function TicketWhatsAppStatus({ ticket, currentUser, fullWidth = false }) {
  const verified =
    ticket.whatsappVerified === true ||
    isTicketPhoneVerified(ticket.phone, currentUser);

  return (
    <div className={fullWidth ? 'bp-detail-full' : undefined}>
      <span className="bp-label">whatsapp</span>
      <div className="bp-wa-status-row">
        <span className="bp-val bp-val-inline">+91 {ticket.phone}</span>
        {verified ? (
          <VerifiedSellerBadge variant="stamp" />
        ) : (
          <span className="bp-wa-badge is-unverified">not verified</span>
        )}
      </div>
    </div>
  );
}

function TicketHostScreen({
  currentUser,
  activeTab = 'host',
  initialMode = 'train',
  onTabChange,
  onModeChange,
  onAuthenticated,
  onSignOut,
  onSwitchPath,
  onBackHome,
}) {
  const [initialDraft] = useState(() => loadSavedHostDraft());
  const [syncedInitialMode, setSyncedInitialMode] = useState(initialMode);
  const [viewStep, setViewStep] = useState(() =>
    initialDraft?.viewStep === 'preview' ? 'preview' : 'form',
  );
  const [form, setForm] = useState(() =>
    initialDraft?.form
      ? { ...createInitialForm(currentUser, initialMode), ...initialDraft.form }
      : createInitialForm(currentUser, initialMode),
  );
  if (syncedInitialMode !== initialMode) {
    setSyncedInitialMode(initialMode);
    if (form.mode !== initialMode) {
      setForm((prev) => ({ ...prev, mode: initialMode }));
    }
  }
  const [formRouteStops, setFormRouteStops] = useState(() =>
    Array.isArray(initialDraft?.formRouteStops)
      ? initialDraft.formRouteStops
      : [],
  );
  const [trainSuggestions, setTrainSuggestions] = useState([]);
  const [fromSuggestions, setFromSuggestions] = useState([]);
  const [toSuggestions, setToSuggestions] = useState([]);
  const [formError, setFormError] = useState('');
  const [myTicketsError, setMyTicketsError] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [publishedTicket, setPublishedTicket] = useState(null);
  const [copiedId, setCopiedId] = useState('');
  const [tickets, setTickets] = useState([]);
  const [urgentRequests, setUrgentRequests] = useState([]);
  const [loadedHostId, setLoadedHostId] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authIntent, setAuthIntent] = useState('publish');
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [acceptingTerms, setAcceptingTerms] = useState(false);
  const [termsError, setTermsError] = useState('');
  const [showVerifyHint, setShowVerifyHint] = useState(false);
  const [verifyingTicketId, setVerifyingTicketId] = useState(null);
  const [editingTicket, setEditingTicket] = useState(null);
  const [recentlyVerifiedPhones, setRecentlyVerifiedPhones] = useState([]);
  const verifyNoticeTimersRef = useRef({});

  useEffect(() => {
    const timers = verifyNoticeTimersRef.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
    };
  }, []);

  const cleanFormPhone = form.phone.trim();
  const hasValidWhatsApp = /^[6-9]\d{9}$/.test(cleanFormPhone);
  const visibleTickets = currentUser?.id ? tickets : [];
  const isPhoneAlreadyVerified =
    hasValidWhatsApp &&
    (isTicketPhoneVerified(cleanFormPhone, currentUser) ||
      visibleTickets.some(
        (item) =>
          item.whatsappVerified === true &&
          String(item.phone || '').trim() === cleanFormPhone,
      ));
  const hasDifferentVerifiedNumber =
    Boolean(currentUser?.whatsappVerified) &&
    Boolean(currentUser?.phone) &&
    hasValidWhatsApp &&
    !isPhoneAlreadyVerified;
  const loadingTickets =
    Boolean(currentUser?.id) && loadedHostId !== currentUser.id;
  const activeTrainTicketsUsed = currentUser?.id
    ? getActiveTrainTicketCount(visibleTickets)
    : 0;
  const remainingTrainSlots = Math.max(
    0,
    MAX_TRAIN_TICKETS_PER_ACCOUNT - activeTrainTicketsUsed,
  );

  const todayIso = getTodayIsoDate();
  const modeMeta = MODE_LABELS[form.mode];

  useEffect(() => {
    let cancelled = false;
    loadActiveUrgentRequests().then((rows) => {
      if (!cancelled) setUrgentRequests(rows);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!currentUser?.id) return undefined;

    loadHostTickets(currentUser.id).then((rows) => {
      if (!cancelled) {
        setTickets(rows);
        setLoadedHostId(currentUser.id);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [currentUser?.id]);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (formError) setFormError('');
  };

  const handlePhoneVerified = useCallback(
    (verifiedPhone, status, { silent = false } = {}) => {
      setShowVerifyHint(false);
      setVerifyingTicketId(null);
      const cleanVerified = String(verifiedPhone || '').trim();
      if (cleanVerified && !silent) {
        setRecentlyVerifiedPhones((prev) =>
          prev.includes(cleanVerified) ? prev : [...prev, cleanVerified],
        );
        if (verifyNoticeTimersRef.current[cleanVerified]) {
          clearTimeout(verifyNoticeTimersRef.current[cleanVerified]);
        }
        verifyNoticeTimersRef.current[cleanVerified] = setTimeout(() => {
          setRecentlyVerifiedPhones((prev) =>
            prev.filter((p) => p !== cleanVerified),
          );
          delete verifyNoticeTimersRef.current[cleanVerified];
        }, 3500);
      }
      if (currentUser) {
        const nextPhones = Array.isArray(status?.verifiedPhones)
          ? status.verifiedPhones
          : Array.from(
              new Set([...(currentUser.verifiedPhones || []), verifiedPhone]),
            );
        onAuthenticated?.({
          ...currentUser,
          phone: verifiedPhone,
          whatsappVerified: true,
          verifiedPhones: nextPhones,
        });
      }
      setTickets((prev) =>
        prev.map((item) =>
          String(item.phone || '').trim() === verifiedPhone
            ? { ...item, whatsappVerified: true }
            : item,
        ),
      );
      setPublishedTicket((prev) =>
        prev && String(prev.phone || '').trim() === verifiedPhone
          ? { ...prev, whatsappVerified: true }
          : prev,
      );
    },
    [currentUser, onAuthenticated],
  );

  useEffect(() => {
    if (!hasValidWhatsApp || isPhoneAlreadyVerified || !currentUser?.id) {
      return undefined;
    }

    let cancelled = false;
    checkWhatsAppVerificationStatus(cleanFormPhone).then((status) => {
      if (!cancelled && status?.verified) {
        handlePhoneVerified(cleanFormPhone, status, { silent: true });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    hasValidWhatsApp,
    isPhoneAlreadyVerified,
    cleanFormPhone,
    currentUser?.id,
    handlePhoneVerified,
  ]);

  const applyTrainMatch = (train) => {
    const fromLabel = train.fromCode
      ? `${train.fromName} (${train.fromCode})`
      : train.fromName;
    const toLabel = train.toCode
      ? `${train.toName} (${train.toCode})`
      : train.toName;

    setTrainSuggestions([]);
    setFromSuggestions([]);
    setToSuggestions([]);
    setForm((prev) => ({
      ...prev,
      trainNumber: train.number,
      serviceName: `${train.number} – ${train.name}`,
      from: fromLabel,
      to: toLabel,
      notes: train.via ? `Via ${train.via}` : prev.notes,
    }));

    if (Array.isArray(train.stops) && train.stops.length > 0) {
      setFormRouteStops(train.stops);
    } else if (/^\d{5}$/.test(String(train.number || ''))) {
      fetchTrainRouteStops(String(train.number)).then((info) => {
        if (info && Array.isArray(info.stops)) {
          setFormRouteStops(info.stops);
        }
      });
    }
  };

  const handleTrainNumberChange = async (value) => {
    const cleanInput = value.trim();
    const digitsOnly = cleanInput.replace(/\D/g, '').slice(0, 5);

    setForm((prev) => ({
      ...prev,
      trainNumber: /^\d+$/.test(cleanInput) ? digitsOnly : cleanInput,
    }));
    if (formError) setFormError('');

    if (digitsOnly.length === 5 && /^\d+$/.test(cleanInput)) {
      const exact = await findTrainByNumber(digitsOnly);
      if (exact) {
        applyTrainMatch(exact);
        return;
      }

      const liveInfo = await fetchTrainRouteStops(digitsOnly);
      if (liveInfo && liveInfo.stops.length > 0) {
        const firstStop = liveInfo.stops[0];
        const lastStop = liveInfo.stops[liveInfo.stops.length - 1];
        applyTrainMatch({
          number: digitsOnly,
          name: liveInfo.trainName || `Train ${digitsOnly}`,
          fromCode: firstStop?.code || '',
          fromName: firstStop?.name || '',
          toCode: lastStop?.code || '',
          toName: lastStop?.name || '',
          via: '',
          stops: liveInfo.stops,
        });
        return;
      }
    }

    if (cleanInput.length >= 2) {
      const matches = await searchTrains(cleanInput, 6);
      setTrainSuggestions(matches);
    } else {
      setTrainSuggestions([]);
    }
  };

  const handleStationInput = async (field, value) => {
    updateField(field, value);
    if (form.mode !== 'train') return;

    if (value.trim().length >= 2) {
      const matches = await searchStations(value, 6);
      if (field === 'from') {
        setFromSuggestions(matches);
      } else {
        setToSuggestions(matches);
      }
    } else if (field === 'from') {
      setFromSuggestions([]);
    } else {
      setToSuggestions([]);
    }
  };

  const handleSwapRoute = () => {
    setForm((prev) => ({
      ...prev,
      from: prev.to,
      to: prev.from,
    }));
    setFromSuggestions([]);
    setToSuggestions([]);
  };

  const handlePreview = (event) => {
    event.preventDefault();

    if (form.mode === 'train' && !form.serviceName.trim() && !form.trainNumber.trim()) {
      setFormError('enter a train number or train name');
      return;
    }
    if (form.mode !== 'train' && !form.serviceName.trim()) {
      setFormError(`enter your ${modeMeta.serviceLabel}`);
      return;
    }
    if (!form.from.trim() || !form.to.trim()) {
      setFormError(
        `enter both ${modeMeta.fromLabel || 'origin'} and ${modeMeta.toLabel || 'destination'}`,
      );
      return;
    }
    const scheduleLabels = getScheduleLabels(form.mode);
    if (!form.date) {
      setFormError(`select your ${scheduleLabels.dateLabel}`);
      return;
    }
    if (form.date < todayIso) {
      setFormError(`${scheduleLabels.dateLabel} cannot be in the past`);
      return;
    }
    if (
      hasScheduledTimePassedToday({
        mode: form.mode,
        date: form.date,
        departureTime: form.departureTime,
      })
    ) {
      setFormError(`${scheduleLabels.timeLabel} has already passed for today`);
      return;
    }
    if (!form.price.trim() || Number(form.price) <= 0) {
      setFormError(
        showsTicketCount(form.mode)
          ? `please enter selling price per ${getUnitLabel(form.mode)}`
          : 'please enter selling price',
      );
      return;
    }
    if (form.originalPrice.trim() && Number(form.originalPrice) <= 0) {
      setFormError('original price must be greater than 0');
      return;
    }
    if (
      form.originalPrice.trim() &&
      Number(form.price) > Number(form.originalPrice)
    ) {
      setFormError(
        'selling price cannot be greater than original price',
      );
      return;
    }
    const maxTicketLimit = form.mode === 'train' ? MAX_TRAIN_TICKETS_PER_ACCOUNT : 20;
    const cleanCount = showsTicketCount(form.mode)
      ? Number(form.ticketCount)
      : 1;
    if (
      showsTicketCount(form.mode) &&
      (!Number.isInteger(cleanCount) ||
        cleanCount < 1 ||
        cleanCount > maxTicketLimit)
    ) {
      setFormError(
        form.mode === 'train'
          ? 'max 3 train tickets allowed per account'
          : `number of ${getUnitLabel(form.mode)}s must be between 1 and 20`,
      );
      return;
    }
    if (currentUser?.id) {
      const previewServiceName =
        form.serviceName.trim() ||
        (form.mode === 'train' && form.trainNumber.trim()
          ? `Train ${form.trainNumber.trim()}`
          : `${form.mode.toUpperCase()} Ticket`);

      const policy = validateListingPolicy({
        candidate: {
          mode: form.mode,
          trainNumber: form.trainNumber.trim(),
          serviceName: previewServiceName,
          from: form.from.trim(),
          to: form.to.trim(),
          date: form.date,
          departureTime: form.departureTime.trim(),
          seatClass: showsSeatClass(form.mode)
            ? form.seatClass.trim() || getDefaultSeatClass(form.mode)
            : getDefaultSeatClass(form.mode),
          ticketCount: cleanCount,
        },
        existingTickets: visibleTickets,
      });
      if (!policy.ok) {
        setFormError(policy.error);
        return;
      }
    }
    if (!/^[6-9]\d{9}$/.test(form.phone.trim())) {
      setFormError('enter a valid 10-digit whatsapp number');
      return;
    }

    setFormError('');
    setViewStep('preview');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmPublish = async (
    overrideUser = null,
    { bypassTermsCheck = false } = {},
  ) => {
    if (publishing) return;

    const activeUser =
      overrideUser && typeof overrideUser === 'object' && overrideUser.id
        ? overrideUser
        : currentUser;

    if (!activeUser?.id) {
      setAuthIntent('publish');
      setShowAuthModal(true);
      return;
    }

    if (!bypassTermsCheck) {
      const alreadyAccepted = await checkHostTermsAccepted(activeUser);
      if (!alreadyAccepted) {
        setTermsError('');
        setShowTermsModal(true);
        return;
      }
    }

    setPublishing(true);

    try {
      const cleanTrainNo =
        form.mode === 'train'
          ? (form.trainNumber.match(/\b(\d{5})\b/)?.[1] ||
              form.serviceName.match(/\b(\d{5})\b/)?.[1] ||
              '')
          : '';

      let routeStops = [];
      let liveTrainName = '';
      if (cleanTrainNo) {
        const routeInfo = await fetchTrainRouteStops(cleanTrainNo);
        if (routeInfo) {
          routeStops = routeInfo.stops;
          liveTrainName = routeInfo.trainName;
        }
      }

      const resolvedServiceName =
        form.serviceName.trim() ||
        (cleanTrainNo && liveTrainName
          ? `${cleanTrainNo} – ${liveTrainName}`
          : cleanTrainNo
            ? `Train ${cleanTrainNo}`
            : `${form.mode.toUpperCase()} Ticket`);

      const result = await addTicket({
        hostId: activeUser.id,
        mode: form.mode,
        trainNumber: cleanTrainNo,
        routeStops,
        serviceName: resolvedServiceName,
        from: form.from.trim(),
        to: form.to.trim(),
        boardingPoint: form.mode === 'bus' ? form.boardingPoint.trim() : '',
        droppingPoint: form.mode === 'bus' ? form.droppingPoint.trim() : '',
        date: form.date,
        arrivalDate: '',
        departureTime: form.departureTime.trim(),
        arrivalTime: '',
        seatClass: showsSeatClass(form.mode)
          ? form.seatClass.trim() || getDefaultSeatClass(form.mode)
          : getDefaultSeatClass(form.mode),
        seatPreference:
          form.mode === 'bus' || form.mode === 'cab'
            ? form.seatPreference
            : 'any',
        status: form.mode === 'train' ? form.status.trim() || 'Confirmed' : 'Confirmed',
        originalPrice: form.originalPrice.trim(),
        price: form.price.trim(),
        ticketCount: showsTicketCount(form.mode)
          ? Math.max(
              1,
              Math.min(form.mode === 'train' ? 3 : 20, Number(form.ticketCount) || 1),
            )
          : 1,
        isNegotiable: false,
        originalPriceOnly: false,
        phone: form.phone.trim(),
        whatsappVerified: isTicketPhoneVerified(form.phone.trim(), activeUser),
        hostName: activeUser.name || 'Verified Traveler',
        notes: form.notes.trim(),
      });

      if (!result.ok) {
        setFormError(result.error);
        setViewStep('form');
        return;
      }

      const cleanPublishedPhone = String(result.ticket.phone || '').trim();
      const alreadyListedSamePhone = tickets.some(
        (existing) => String(existing.phone || '').trim() === cleanPublishedPhone,
      );
      setTickets((prev) => [result.ticket, ...prev]);
      setPublishedTicket(result.ticket);
      setViewStep('published');
      if (
        !alreadyListedSamePhone &&
        !isTicketPhoneVerified(cleanPublishedPhone, activeUser)
      ) {
        sendUnverifiedWhatsAppAlert(result.ticket, activeUser?.id);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setPublishing(false);
    }
  };

  const handleResetToNew = () => {
    setForm(createInitialForm(currentUser, form.mode));
    setFormRouteStops([]);
    setFormError('');
    setPublishedTicket(null);
    setViewStep('form');
  };

  const handleAcceptTermsAndPublish = async () => {
    if (acceptingTerms) return;
    setAcceptingTerms(true);
    setTermsError('');
    try {
      const res = await recordHostTermsAcceptance(currentUser);
      if (!res.ok) {
        setTermsError(res.error || 'could not save agreement — please try again.');
        return;
      }
      if (res.user) {
        onAuthenticated?.(res.user);
      }
      setShowTermsModal(false);
      await handleConfirmPublish(res.user || currentUser, {
        bypassTermsCheck: true,
      });
    } finally {
      setAcceptingTerms(false);
    }
  };

  const handleCopyShare = async (ticket, idKey) => {
    try {
      await navigator.clipboard.writeText(buildWhatsAppShareText(ticket));
      setCopiedId(idKey);
      setTimeout(() => setCopiedId(''), 1800);
    } catch {
      setCopiedId('');
    }
  };

  const handleAvailabilityChange = async (id, availability) => {
    setMyTicketsError('');
    const result = await updateTicketAvailability(id, availability);
    if (result.ok) {
      setTickets((prev) =>
        prev.map((item) => (item.id === id ? result.ticket : item)),
      );
    } else if (result.error) {
      setMyTicketsError(result.error);
    }
  };

  const handleDeleteTicket = async (id) => {
    setMyTicketsError('');
    const ok = await deleteTicket(id);
    if (ok) {
      setTickets((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const previewData = {
    mode: form.mode,
    routeStops: formRouteStops,
    serviceName:
      form.serviceName.trim() ||
      (form.mode === 'train'
        ? `Train ${form.trainNumber.trim()}`
        : `${form.mode.toUpperCase()} Ticket`),
    from: form.from.trim(),
    to: form.to.trim(),
    boardingPoint: form.mode === 'bus' ? form.boardingPoint.trim() : '',
    droppingPoint: form.mode === 'bus' ? form.droppingPoint.trim() : '',
    date: form.date,
    departureTime: form.departureTime.trim(),
    seatClass: showsSeatClass(form.mode)
      ? form.seatClass.trim() || getDefaultSeatClass(form.mode)
      : getDefaultSeatClass(form.mode),
    seatPreference:
      form.mode === 'bus' || form.mode === 'cab' ? form.seatPreference : 'any',
    status: form.mode === 'train' ? form.status.trim() || 'Confirmed' : 'Confirmed',
    originalPrice: form.originalPrice.trim(),
    price: form.price.trim(),
    ticketCount: showsTicketCount(form.mode)
      ? Math.max(1, Math.min(20, Number(form.ticketCount) || 1))
      : 1,
    phone: form.phone.trim(),
    notes: form.notes.trim(),
  };

  const getMatchesForTicket = (ticketLike) => {
    if (!urgentRequests.length || !ticketLike?.date) return [];
    const matched = [];
    for (const req of urgentRequests) {
      const res = doesTicketMatchUrgentRequest(ticketLike, req);
      if (res.matched) {
        matched.push({ ...req, matchType: res.matchType });
      }
    }
    return matched;
  };

  const draftMatches = useMemo(() => {
    if (!urgentRequests.length || !form.date || !form.from.trim() || !form.to.trim()) {
      return [];
    }
    const draftTicket = {
      mode: form.mode,
      availability: 'available',
      from: form.from,
      to: form.to,
      date: form.date,
      routeStops: formRouteStops,
      notes: form.notes,
    };
    return urgentRequests.reduce((acc, req) => {
      const res = doesTicketMatchUrgentRequest(draftTicket, req);
      if (res.matched) acc.push({ ...req, matchType: res.matchType });
      return acc;
    }, []);
  }, [urgentRequests, form.mode, form.from, form.to, form.date, form.notes, formRouteStops]);

  const draftPricing = getTicketPricing({
    originalPrice: form.originalPrice,
    price: form.price,
    ticketCount: form.ticketCount,
  });

  const sellingExceedsOriginal =
    form.originalPrice.trim() !== '' &&
    form.price.trim() !== '' &&
    Number(form.originalPrice) > 0 &&
    Number(form.price) > Number(form.originalPrice);

  const getAvailableClasses = () => {
    if (form.mode !== 'train') return modeMeta.quickClasses;
    const nameLower = form.serviceName.toLowerCase();
    if (/vande bharat/.test(nameLower)) {
      return /sleeper/.test(nameLower) ? ['1A', '2A', '3A'] : ['CC', 'EC'];
    }
    if (/shatabdi/.test(nameLower)) return ['CC', 'EC'];
    if (/rajdhani/.test(nameLower)) return ['1A', '2A', '3A'];
    return modeMeta.quickClasses;
  };

  const availableClasses = getAvailableClasses();
  const showTimeInput = showsTimeField(form.mode);
  const showCountInput = showsTicketCount(form.mode);
  const countInScheduleRow = !showTimeInput && showCountInput;
  const countWithPhoneRow =
    showCountInput && !countInScheduleRow && form.mode === 'movie';

  const ticketCountField = (
    <div className="field-wrap">
      <label className="field-label" htmlFor="ticketCount">
        {form.mode === 'train'
          ? currentUser?.id && activeTrainTicketsUsed > 0
            ? `tickets available (${remainingTrainSlots} left of 3/account)`
            : 'tickets available (max 3 per account)'
          : `${getUnitLabel(form.mode)}s available`}
      </label>
      <div className="ticket-qty-row">
        <div className="quick-chips-row ticket-qty-chips">
          {(form.mode === 'train' ? [1, 2, 3] : [1, 2, 3, 4, 5]).map((qty) => {
            const isDisabled =
              form.mode === 'train' &&
              Boolean(currentUser?.id) &&
              qty > remainingTrainSlots;
            return (
              <button
                key={qty}
                type="button"
                disabled={isDisabled}
                className={`quick-chip ${
                  Number(form.ticketCount) === qty ? 'is-selected' : ''
                }`}
                onClick={() => updateField('ticketCount', qty)}
              >
                {qty}
              </button>
            );
          })}
        </div>
        {form.mode !== 'train' ? (
          <input
            id="ticketCount"
            type="number"
            min="1"
            max="20"
            className="field-input ticket-qty-input"
            aria-label={`Custom number of ${getUnitLabel(form.mode)}s`}
            value={form.ticketCount}
            onChange={(e) =>
              updateField(
                'ticketCount',
                e.target.value.replace(/\D/g, '').slice(0, 2),
              )
            }
          />
        ) : null}
      </div>
      {form.mode === 'train' &&
      currentUser?.id &&
      remainingTrainSlots === 0 ? (
        <p className="field-helper-limit">
          3/3 active train tickets used — mark a ticket sold or delete one in{' '}
          <button
            type="button"
            className="field-helper-link"
            onClick={() => onTabChange?.('my-tickets', form.mode)}
          >
            my tickets
          </button>{' '}
          to post more.
        </p>
      ) : null}
    </div>
  );

  return (
    <div className="host-screen">
      <AppNavbar
        activeTab={activeTab}
        onTabChange={(tab) => {
          onTabChange?.(tab, form.mode);
          if (tab === 'host' && viewStep === 'published') {
            handleResetToNew();
          }
        }}
        ticketCount={visibleTickets.length}
        currentUser={currentUser}
        onSignIn={() => {
          setAuthIntent('signin');
          setShowAuthModal(true);
        }}
        onSwitchPath={onSwitchPath}
        onSignOut={onSignOut}
        onBackHome={onBackHome}
      />

      <main className="host-main">
        {activeTab === 'host' && viewStep === 'form' ? (
          <div className="host-flow">
            <div className="host-page-head">
              <h1 className="host-title">
                {modeMeta.heroLead || 'host your'}{' '}
                <span className="host-title-accent">
                  {modeMeta.heroAccent || 'spare seat'}
                </span>
              </h1>
              <p className="host-subtitle">
                {modeMeta.heroSubtitle ||
                  'enter your details cleanly below to list on catch your ticket.'}
              </p>
            </div>

            <form className="clean-card host-form-card" onSubmit={handlePreview}>
              <div className="mode-bar-wrap">
                <div
                  className="mode-selector"
                  role="tablist"
                  aria-label="Ticket category"
                  style={{
                    '--mode-count': HOST_MODES.length,
                    '--mode-index': Math.max(0, HOST_MODES.indexOf(form.mode)),
                  }}
                >
                  {HOST_MODES.map((modeKey) => (
                    <button
                      key={modeKey}
                      type="button"
                      role="tab"
                      aria-selected={form.mode === modeKey}
                      className={`mode-tab ${form.mode === modeKey ? 'is-active' : ''}`}
                      onClick={(event) => {
                        event.currentTarget?.scrollIntoView?.({
                          behavior: 'smooth',
                          inline: 'center',
                          block: 'nearest',
                        });
                        onModeChange?.(modeKey);
                        setFormRouteStops([]);
                        setTrainSuggestions([]);
                        setFromSuggestions([]);
                        setToSuggestions([]);
                        setForm((prev) => ({
                          ...prev,
                          mode: modeKey,
                          trainNumber: '',
                          serviceName: '',
                          boardingPoint: '',
                          droppingPoint: '',
                          departureTime: '',
                          seatPreference: 'any',
                          status: 'Confirmed',
                          ticketCount:
                            modeKey === 'train'
                              ? Math.max(
                                  1,
                                  Math.min(
                                    Number(prev.ticketCount) || 1,
                                    currentUser?.id
                                      ? Math.max(1, remainingTrainSlots)
                                      : MAX_TRAIN_TICKETS_PER_ACCOUNT,
                                  ),
                                )
                              : prev.ticketCount,
                        }));
                      }}
                    >
                      <span className="mode-icon-wrap" aria-hidden="true">
                        <TravelModeIllustration
                          mode={modeKey}
                          active={form.mode === modeKey}
                        />
                      </span>
                      <span className="mode-tab-label">
                        {MODE_LABELS[modeKey].tabLabel}
                      </span>
                    </button>
                  ))}
                  <span className="mode-active-slot" aria-hidden="true">
                    <span className="mode-active-bar" />
                  </span>
                </div>
              </div>

              {form.mode === 'train' ? (
                <div className="train-lookup-block">
                  <div className="train-lookup-grid">
                    <div className="field-wrap autocomplete-wrap">
                      <label className="field-label" htmlFor="trainNumber">
                        train number or name
                      </label>
                      <input
                        id="trainNumber"
                        type="text"
                        className="field-input"
                        value={form.trainNumber}
                        onChange={(e) => handleTrainNumberChange(e.target.value)}
                        onBlur={() => setTimeout(() => setTrainSuggestions([]), 160)}
                        placeholder="e.g. 12952 or Rajdhani"
                        autoComplete="off"
                      />
                      {trainSuggestions.length > 0 ? (
                        <div className="autocomplete-menu" role="listbox">
                          {trainSuggestions.map((train) => (
                            <button
                              key={train.number}
                              type="button"
                              className="autocomplete-item"
                              onMouseDown={() => applyTrainMatch(train)}
                            >
                              <span className="ac-primary">
                                <strong>{train.number}</strong> — {train.name}
                              </span>
                              <span className="ac-sub ac-sub-route">
                                <span>{train.fromCode || train.fromName}</span>
                                <SharpArrow className="ac-arrow" />
                                <span>{train.toCode || train.toName}</span>
                              </span>
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    <div className="field-wrap">
                      <label className="field-label" htmlFor="serviceName">
                        {modeMeta.serviceLabel}
                      </label>
                      <input
                        id="serviceName"
                        type="text"
                        className="field-input"
                        value={form.serviceName}
                        onChange={(e) => updateField('serviceName', e.target.value)}
                        placeholder={modeMeta.servicePlaceholder}
                      />
                    </div>
                  </div>

                  <p className="train-edit-note">
                    if train name or route looks outdated, feel free to edit it manually.
                  </p>
                </div>
              ) : (
                <div className="field-wrap single-service-field">
                  <label className="field-label" htmlFor="serviceName">
                    {modeMeta.serviceLabel}
                  </label>
                  <input
                    id="serviceName"
                    type="text"
                    className="field-input"
                    value={form.serviceName}
                    onChange={(e) => updateField('serviceName', e.target.value)}
                    placeholder={modeMeta.servicePlaceholder}
                  />
                  {modeMeta.serviceHelper ? (
                    <p className="field-helper-note">{modeMeta.serviceHelper}</p>
                  ) : null}
                </div>
              )}

              <div
                className={`route-grid ${
                  isSwappableRouteMode(form.mode) ? '' : 'is-no-swap'
                }`}
              >
                <div className="field-wrap autocomplete-wrap">
                  <label className="field-label" htmlFor="fromInput">
                    {modeMeta.fromLabel || 'from'}
                  </label>
                  <input
                    id="fromInput"
                    type="text"
                    className="field-input"
                    value={form.from}
                    onChange={(e) => handleStationInput('from', e.target.value)}
                    onBlur={() => setTimeout(() => setFromSuggestions([]), 160)}
                    placeholder={modeMeta.fromPlaceholder}
                    autoComplete="off"
                  />
                  {fromSuggestions.length > 0 ? (
                    <div className="autocomplete-menu" role="listbox">
                      {fromSuggestions.map((st) => (
                        <button
                          key={st.code}
                          type="button"
                          className="autocomplete-item"
                          onMouseDown={() => {
                            updateField('from', st.label);
                            setFromSuggestions([]);
                          }}
                        >
                          <span className="ac-primary">{st.name}</span>
                          <span className="ac-sub">{st.code}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>

                {isSwappableRouteMode(form.mode) ? (
                  <button
                    type="button"
                    className="swap-btn"
                    onClick={handleSwapRoute}
                    aria-label="Swap origin and destination"
                    title="Swap route"
                  >
                    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <path
                        d="M4 7H15.5M12.5 4L15.75 7L12.5 10"
                        stroke="currentColor"
                        strokeWidth="1.65"
                        strokeLinecap="square"
                        strokeLinejoin="miter"
                      />
                      <path
                        d="M16 13H4.5M7.5 10L4.25 13L7.5 16"
                        stroke="currentColor"
                        strokeWidth="1.65"
                        strokeLinecap="square"
                        strokeLinejoin="miter"
                      />
                    </svg>
                  </button>
                ) : null}

                <div className="field-wrap autocomplete-wrap">
                  <label className="field-label" htmlFor="toInput">
                    {modeMeta.toLabel || 'to'}
                  </label>
                  <input
                    id="toInput"
                    type="text"
                    className="field-input"
                    value={form.to}
                    onChange={(e) => handleStationInput('to', e.target.value)}
                    onBlur={() => setTimeout(() => setToSuggestions([]), 160)}
                    placeholder={modeMeta.toPlaceholder}
                    autoComplete="off"
                  />
                  {toSuggestions.length > 0 ? (
                    <div className="autocomplete-menu" role="listbox">
                      {toSuggestions.map((st) => (
                        <button
                          key={st.code}
                          type="button"
                          className="autocomplete-item"
                          onMouseDown={() => {
                            updateField('to', st.label);
                            setToSuggestions([]);
                          }}
                        >
                          <span className="ac-primary">{st.name}</span>
                          <span className="ac-sub">{st.code}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>

              {form.mode === 'bus' ? (
                <div className="two-col-grid">
                  <div className="field-wrap">
                    <label className="field-label" htmlFor="boardingPoint">
                      boarding point (optional)
                    </label>
                    <input
                      id="boardingPoint"
                      type="text"
                      className="field-input"
                      value={form.boardingPoint}
                      onChange={(e) => updateField('boardingPoint', e.target.value)}
                      placeholder="e.g. Miyapur / Silk Board / PAP Chowk"
                    />
                  </div>

                  <div className="field-wrap">
                    <label className="field-label" htmlFor="droppingPoint">
                      dropping point (optional)
                    </label>
                    <input
                      id="droppingPoint"
                      type="text"
                      className="field-input"
                      value={form.droppingPoint}
                      onChange={(e) => updateField('droppingPoint', e.target.value)}
                      placeholder="e.g. Kashmere Gate ISBT / Majestic"
                    />
                  </div>
                </div>
              ) : null}

              <div
                className={
                  showTimeInput || countInScheduleRow ? 'two-col-grid' : undefined
                }
              >
                <div className="field-wrap">
                  <label className="field-label" htmlFor="journeyDate">
                    {getScheduleLabels(form.mode).dateLabel}
                  </label>
                  <input
                    id="journeyDate"
                    type="date"
                    min={todayIso}
                    className="field-input"
                    value={form.date}
                    onChange={(e) => updateField('date', e.target.value)}
                  />
                </div>

                {showTimeInput ? (
                  <div className="field-wrap">
                    <label className="field-label" htmlFor="journeyTime">
                      {getScheduleLabels(form.mode).timeLabel}
                    </label>
                    <input
                      id="journeyTime"
                      type="time"
                      className="field-input"
                      value={form.departureTime}
                      onChange={(e) => updateField('departureTime', e.target.value)}
                    />
                  </div>
                ) : countInScheduleRow ? (
                  ticketCountField
                ) : null}
              </div>

              <div className="two-col-grid">
                <div className="field-wrap">
                  <label className="field-label" htmlFor="originalPrice">
                    {form.mode === 'voucher'
                      ? 'voucher value (₹ / voucher, optional)'
                      : showsTicketCount(form.mode)
                        ? `original price (₹ / ${getUnitLabel(form.mode)}, optional)`
                        : 'original price (₹, optional)'}
                  </label>
                  <input
                    id="originalPrice"
                    type="number"
                    min="1"
                    className="field-input"
                    value={form.originalPrice}
                    onChange={(e) => updateField('originalPrice', e.target.value)}
                    placeholder={modeMeta.originalPricePlaceholder || 'e.g. 1450'}
                  />
                </div>

                <div className="field-wrap">
                  <label className="field-label" htmlFor="ticketFare">
                    {showsTicketCount(form.mode)
                      ? `selling price (₹ / ${getUnitLabel(form.mode)})`
                      : 'selling price (₹)'}
                  </label>
                  <input
                    id="ticketFare"
                    type="number"
                    min="1"
                    className="field-input"
                    value={form.price}
                    onChange={(e) => updateField('price', e.target.value)}
                    placeholder={modeMeta.pricePlaceholder || 'e.g. 990'}
                  />
                </div>
              </div>

              {sellingExceedsOriginal ? (
                <div className="fare-error-strip" role="alert">
                  selling price (₹{Number(form.price)}) cannot be greater than
                  original price (₹{Number(form.originalPrice)})
                </div>
              ) : draftPricing.hasDiscount ? (
                <div className="fare-savings-strip" role="status">
                  <span className="fare-savings-badge">
                    {draftPricing.discountPercent}% off
                  </span>
                  <span className="fare-savings-text">
                    selling ₹{draftPricing.sellingPrice} vs original{' '}
                    <s>₹{draftPricing.originalPrice}</s> · seekers save ₹
                    {draftPricing.savings}
                    {showsTicketCount(form.mode)
                      ? ` per ${getUnitLabel(form.mode)}`
                      : ''}
                  </span>
                </div>
              ) : null}

              {showCountInput && !countInScheduleRow && !countWithPhoneRow ? (
                <div
                  className={
                    form.mode === 'train' ||
                    form.mode === 'bus' ||
                    form.mode === 'cab'
                      ? 'two-col-grid'
                      : undefined
                  }
                >
                  {ticketCountField}

                  {form.mode === 'train' ? (
                    <div className="field-wrap seat-pref-field">
                      <span className="field-label">ticket status</span>
                      <div
                        className="radio-row"
                        role="radiogroup"
                        aria-label="Ticket status"
                      >
                        {(['Confirmed', 'RAC', 'Waitlist']).map((statusOpt) => (
                          <label key={statusOpt} className="radio-option">
                            <input
                              type="radio"
                              name="ticketStatus"
                              className="radio-native"
                              value={statusOpt}
                              checked={form.status === statusOpt}
                              onChange={() => updateField('status', statusOpt)}
                            />
                            <span className="radio-circle" aria-hidden="true">
                              <span className="radio-dot" />
                            </span>
                            <span>{statusOpt}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ) : form.mode === 'bus' || form.mode === 'cab' ? (
                    <div className="field-wrap seat-pref-field">
                      <span className="field-label">{getSeatPrefFieldLabel(form.mode)}</span>
                      <div
                        className="radio-row"
                        role="radiogroup"
                        aria-label={getSeatPrefFieldLabel(form.mode)}
                      >
                        {(['any', 'female', 'male']).map((prefKey) => (
                          <label key={prefKey} className="radio-option">
                            <input
                              type="radio"
                              name="seatPreference"
                              className="radio-native"
                              value={prefKey}
                              checked={form.seatPreference === prefKey}
                              onChange={() => updateField('seatPreference', prefKey)}
                            />
                            <span className="radio-circle" aria-hidden="true">
                              <span className="radio-dot" />
                            </span>
                            <span>{SEAT_PREF_LABELS[prefKey]}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div
                className={
                  countWithPhoneRow || showsSeatClass(form.mode)
                    ? 'two-col-grid'
                    : undefined
                }
              >
                {countWithPhoneRow ? ticketCountField : null}

                <div className="field-wrap">
                  <label className="field-label" htmlFor="whatsappPhone">
                    whatsapp number (+91)
                  </label>
                  <div className="phone-input-wrap">
                    <input
                      id="whatsappPhone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      className={`field-input ${isPhoneAlreadyVerified ? 'has-verified-mark' : ''}`}
                      value={form.phone}
                      onChange={(e) =>
                        updateField(
                          'phone',
                          e.target.value.replace(/\D/g, '').slice(0, 10),
                        )
                      }
                      placeholder="10-digit number"
                    />
                    {isPhoneAlreadyVerified ? (
                      <span
                        className="phone-verified-mark"
                        title="verified WhatsApp number"
                        aria-label="verified WhatsApp number"
                      >
                        <svg
                          width="24"
                          height="24"
                          viewBox="0 0 24 24"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M6.4 12.5L10.2 16.3L17.8 8.2"
                            stroke="#22c55e"
                            strokeWidth="3.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                    ) : null}
                  </div>
                </div>

                {showsSeatClass(form.mode) ? (
                  <div className="field-wrap">
                    <label className="field-label" htmlFor="seatClass">
                      {getSeatClassLabel(form.mode)}
                    </label>
                    <input
                      id="seatClass"
                      type="text"
                      className="field-input"
                      value={form.seatClass}
                      onChange={(e) => updateField('seatClass', e.target.value)}
                      placeholder={modeMeta.classPlaceholder}
                    />
                    <div className="quick-chips-row">
                      {availableClasses.map((cls) => (
                        <button
                          key={cls}
                          type="button"
                          className={`quick-chip ${
                            form.seatClass.toUpperCase().startsWith(cls.toUpperCase())
                              ? 'is-selected'
                              : ''
                          }`}
                          onClick={() => updateField('seatClass', cls)}
                        >
                          {cls}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="field-wrap">
                <label className="field-label" htmlFor="ticketNotes">
                  notes (optional)
                </label>
                <textarea
                  id="ticketNotes"
                  rows={2}
                  className="field-textarea"
                  value={form.notes}
                  onChange={(e) => updateField('notes', e.target.value)}
                  placeholder={modeMeta.notesPlaceholder}
                />
              </div>

              {hasValidWhatsApp && !isPhoneAlreadyVerified ? (
                <VerifySellerCard
                  phone={form.phone}
                  isVerified={false}
                  hasDifferentVerifiedNumber={hasDifferentVerifiedNumber}
                  currentUser={currentUser}
                  expanded={showVerifyHint}
                  onToggle={() => setShowVerifyHint((prev) => !prev)}
                  onRequireAuth={() => {
                    setAuthIntent('signin');
                    setShowAuthModal(true);
                  }}
                  onVerified={handlePhoneVerified}
                />
              ) : null}

              {formError ? <p className="host-error">{formError}</p> : null}

              <UrgentMatchSuggestions
                matches={draftMatches}
                ticketContext={previewData}
              />

              <div className="host-footer-bar">
                <p className="host-form-legal-note">
                  {form.mode === 'train'
                    ? 'Free P2P board — follow Indian Railways rules (no profiteering), honest pricing & our '
                    : 'Free P2P board — list honest fares & follow our '}
                  <a
                    href="/terms"
                    target="_blank"
                    rel="noreferrer"
                    className="host-rules-inline-link"
                  >
                    Terms &amp; Conditions
                  </a>
                  {form.mode === 'train' ? '.' : ' (zero platform payment handling).'}
                </p>

                <div className="host-footer-cta">
                <button type="submit" className="glass-arrow-cta">
                  <span>preview ticket</span>
                  <span className="glass-arrow-circle" aria-hidden="true">
                    <SharpArrow className="glass-arrow glass-arrow-primary" />
                    <SharpArrow className="glass-arrow glass-arrow-secondary" />
                  </span>
                </button>
              </div>
              </div>
            </form>
          </div>
        ) : null}

        {activeTab === 'host' && viewStep === 'preview' ? (
          <div className="host-flow">
            <div className="host-page-head">
              <h1 className="host-title">
                review your <span className="host-title-accent">ticket</span>
              </h1>
              <p className="host-subtitle">
                confirm everything looks right before it goes live to seekers.
              </p>
            </div>

            <div className="boarding-pass-card">
              <div
                className={`boarding-pass-body ${
                  isSwappableRouteMode(previewData.mode) ? '' : 'is-no-route'
                }`}
              >
                <div className="bp-top-row">
                  <TicketTopBadges ticket={previewData} />
                </div>

                <h2 className="bp-service-name">{previewData.serviceName}</h2>

                <HostRouteBox ticket={previewData} />

                <HostDetailsGrid ticket={previewData} currentUser={currentUser} />

                {previewData.notes ? (
                  <p className="bp-notes">{previewData.notes}</p>
                ) : null}
              </div>

              <div className="bp-tear-row" aria-hidden="true">
                <span className="bp-notch bp-notch-left" />
                <span className="bp-dash" />
                <span className="bp-notch bp-notch-right" />
              </div>

              <div className="bp-stub">
                <button
                  type="button"
                  className="bp-edit-btn"
                  onClick={() => setViewStep('form')}
                  disabled={publishing}
                >
                  <SharpArrow direction="left" className="bp-btn-arrow" />
                  <span>edit details</span>
                </button>

                <button
                  type="button"
                  className="glass-arrow-cta"
                  onClick={handleConfirmPublish}
                  disabled={publishing}
                >
                  <span>{publishing ? 'publishing...' : 'confirm & publish'}</span>
                  <span className="glass-arrow-circle" aria-hidden="true">
                    <SharpArrow className="glass-arrow glass-arrow-primary" />
                    <SharpArrow className="glass-arrow glass-arrow-secondary" />
                  </span>
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {activeTab === 'host' && viewStep === 'published' && publishedTicket ? (
          <div className="host-flow">
            <div className="host-page-head">
              <h1 className="host-title">
                your ticket is <span className="host-title-accent">live</span>
              </h1>
              <p className="host-subtitle">
                seekers can now find it and reach you on whatsapp. auto-expires
                after {formatDisplayDate(publishedTicket.date)}.
              </p>
            </div>

            <div className="boarding-pass-card">
              <div
                className={`boarding-pass-body ${
                  isSwappableRouteMode(publishedTicket.mode) ? '' : 'is-no-route'
                }`}
              >
                <div className="bp-top-row">
                  <TicketTopBadges ticket={publishedTicket} />
                  <span className="availability-pill status-available">available</span>
                </div>
                <h2 className="bp-service-name">{publishedTicket.serviceName}</h2>
                <HostRouteBox ticket={publishedTicket} />
                <HostDetailsGrid ticket={publishedTicket} currentUser={currentUser} />
              </div>

              <div className="bp-tear-row" aria-hidden="true">
                <span className="bp-notch bp-notch-left" />
                <span className="bp-dash" />
                <span className="bp-notch bp-notch-right" />
              </div>

              <div className="bp-stub">
                <button
                  type="button"
                  className="bp-edit-btn"
                  onClick={() => handleCopyShare(publishedTicket, 'published')}
                >
                  {copiedId === 'published'
                    ? 'copied whatsapp post'
                    : 'copy whatsapp post'}
                </button>
                <div className="published-actions-right">
                  <button
                    type="button"
                    className="bp-edit-btn"
                    onClick={handleResetToNew}
                  >
                    + host another
                  </button>
                  <button
                    type="button"
                    className="pill-action-btn"
                    onClick={() => onTabChange?.('my-tickets', form.mode)}
                  >
                    view my tickets
                  </button>
                </div>
              </div>
            </div>
            <UrgentMatchSuggestions
              matches={getMatchesForTicket(publishedTicket)}
              ticketContext={publishedTicket}
            />
          </div>
        ) : null}

        {activeTab === 'my-tickets' ? (
          <div className="host-flow">
            <div className="host-page-head">
              <h1 className="host-title">
                your <span className="host-title-accent">hosted tickets</span>
              </h1>
              <p className="host-subtitle">
                update status to stop calls once taken — past dates auto-remove.
              </p>
            </div>

            {!currentUser?.id ? (
              <div className="clean-card empty-state-card">
                <p className="empty-state-title">sign in to view your tickets</p>
                <p className="empty-state-text">
                  create an account or continue with google to manage your live
                  listings.
                </p>
                <button
                  type="button"
                  className="pill-action-btn"
                  onClick={() => {
                    setAuthIntent('signin');
                    setShowAuthModal(true);
                  }}
                >
                  sign in / create account
                </button>
              </div>
            ) : loadingTickets ? (
              <div className="clean-card empty-state-card">
                <p className="empty-state-text">loading your tickets...</p>
              </div>
            ) : visibleTickets.length === 0 ? (
              <div className="clean-card empty-state-card">
                <p className="empty-state-title">no active tickets yet</p>
                <p className="empty-state-text">
                  host a spare seat and manage its live status right here.
                </p>
                <button
                  type="button"
                  className="pill-action-btn"
                  onClick={() => {
                    onTabChange?.('host', form.mode);
                    setViewStep('form');
                  }}
                >
                  host a ticket
                </button>
              </div>
            ) : (
              <div className="my-tickets-list">
                {myTicketsError ? (
                  <p className="host-error my-tickets-error">{myTicketsError}</p>
                ) : null}
                {visibleTickets.map((ticket) => {
                  const ticketPhoneClean = String(ticket.phone || '').trim();
                  const isTicketVerified =
                    ticket.whatsappVerified === true ||
                    isTicketPhoneVerified(ticket.phone, currentUser);
                  const showJustVerifiedCard =
                    isTicketVerified &&
                    recentlyVerifiedPhones.includes(ticketPhoneClean);

                  return (
                  <div key={ticket.id} className="boarding-pass-card">
                    <div
                      className={`boarding-pass-body ${
                        isSwappableRouteMode(ticket.mode) ? '' : 'is-no-route'
                      }`}
                    >
                      <div className="bp-top-row">
                        <TicketTopBadges ticket={ticket} />
                        <span
                          className={`availability-pill status-${ticket.availability.replace(/\s+/g, '-')}`}
                        >
                          {ticket.availability}
                        </span>
                      </div>

                      <h2 className="bp-service-name">{ticket.serviceName}</h2>

                      <HostRouteBox ticket={ticket} />

                      <HostDetailsGrid ticket={ticket} currentUser={currentUser} />

                      {!isTicketVerified || showJustVerifiedCard ? (
                        <VerifySellerCard
                          phone={ticket.phone}
                          isVerified={isTicketVerified}
                          currentUser={currentUser}
                          expanded={verifyingTicketId === ticket.id}
                          onToggle={() =>
                            setVerifyingTicketId((prev) =>
                              prev === ticket.id ? null : ticket.id,
                            )
                          }
                          onRequireAuth={() => {
                            setAuthIntent('signin');
                            setShowAuthModal(true);
                          }}
                          onVerified={handlePhoneVerified}
                        />
                      ) : null}

                      {(ticket.likesCount || 0) > 0 ||
                      (ticket.dislikesCount || 0) > 0 ? (
                        <div className="bp-vote-summary">
                          <span className="bp-vote-pill is-like">
                            <ThumbsUp size={12} strokeWidth={2.2} />
                            <span>{ticket.likesCount || 0} helpful</span>
                          </span>
                          {(ticket.dislikesCount || 0) > 0 ? (
                            <span className="bp-vote-pill is-dislike">
                              <Flag size={12} strokeWidth={2.2} />
                              <span>{ticket.dislikesCount} flagged</span>
                            </span>
                          ) : null}
                        </div>
                      ) : null}

                      {ticket.isHidden ? (
                        <p className="bp-hidden-banner">
                          hidden from seeker search due to community reports
                          {ticket.hiddenReason ? ` (${ticket.hiddenReason})` : ''}.
                        </p>
                      ) : null}
                    </div>

                    <div className="bp-tear-row" aria-hidden="true">
                      <span className="bp-notch bp-notch-left" />
                      <span className="bp-dash" />
                      <span className="bp-notch bp-notch-right" />
                    </div>

                    <div className="bp-stub my-ticket-stub">
                      <div className="status-toggle-group">
                        {(['available', 'on hold', 'sold']).map((state) => (
                          <button
                            key={state}
                            type="button"
                            className={`mini-status-btn ${
                              ticket.availability === state ? 'is-active' : ''
                            }`}
                            onClick={() => handleAvailabilityChange(ticket.id, state)}
                          >
                            {state}
                          </button>
                        ))}
                      </div>

                      <div className="my-ticket-actions">
                        <button
                          type="button"
                          className="bp-edit-btn"
                          onClick={() => {
                            setMyTicketsError('');
                            setEditingTicket(ticket);
                          }}
                        >
                          <Pencil size={13} strokeWidth={2.2} />
                          <span>edit</span>
                        </button>
                        <button
                          type="button"
                          className="bp-edit-btn"
                          onClick={() => handleCopyShare(ticket, ticket.id)}
                        >
                          {copiedId === ticket.id ? 'copied' : 'copy post'}
                        </button>
                        <button
                          type="button"
                          className="bp-delete-btn"
                          onClick={() => handleDeleteTicket(ticket.id)}
                        >
                          delete
                        </button>
                      </div>
                    </div>

                    <UrgentMatchSuggestions
                      matches={getMatchesForTicket(ticket)}
                      ticketContext={ticket}
                    />
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}
      </main>

      <HostAuthModal
        open={showAuthModal}
        intent={authIntent}
        onClose={() => setShowAuthModal(false)}
        onBeforeGoogleRedirect={() =>
          saveHostDraft({ form, formRouteStops, viewStep })
        }
        onAuthenticated={(user) => {
          onAuthenticated?.(user);
          setShowAuthModal(false);
          if (authIntent === 'publish') {
            handleConfirmPublish(user);
          }
        }}
      />

      <HostTermsModal
        open={showTermsModal}
        mode={form.mode}
        submitting={acceptingTerms}
        error={termsError}
        onClose={() => {
          if (!acceptingTerms) {
            setShowTermsModal(false);
          }
        }}
        onAccept={handleAcceptTermsAndPublish}
      />

      {editingTicket ? (
        <EditTicketModal
          key={editingTicket.id}
          ticket={editingTicket}
          existingTickets={visibleTickets}
          currentUser={currentUser}
          onClose={() => setEditingTicket(null)}
          onSaved={(updatedTicket) => {
            setTickets((prev) =>
              prev.map((item) =>
                item.id === updatedTicket.id ? updatedTicket : item,
              ),
            );
          }}
        />
      ) : null}
    </div>
  );
}

export default TicketHostScreen;
