import { useEffect, useMemo, useState } from 'react';
import { Flag, Share2, ThumbsUp } from 'lucide-react';
import AppNavbar from './AppNavbar';
import HostAuthModal from './HostAuthModal';
import DislikeReasonModal from './DislikeReasonModal';
import ShareTicketModal from './ShareTicketModal';
import SeekerSafetyModal from './SeekerSafetyModal';
import SharpArrow from './SharpArrow';
import VerifiedSellerBadge from './VerifiedSellerBadge';
import DiscountBadge from './DiscountBadge';
import { TravelModeIllustration } from './TravelModeIcon';
import { loadActivePublicTickets } from '../data/ticketsStore';
import {
  loadMyTicketVotes,
  removeTicketVote,
  submitTicketVote,
} from '../data/votesStore';
import {
  evaluateTicketMatch,
  getRouteCardLabels,
  isSwappableRouteMode,
} from '../utils/routeMatcher';
import { searchStations } from '../utils/railwayLookup';
import {
  formatTicketCount,
  getFareLabel,
  getFarePerSuffix,
  getScheduleLabels,
  getSeatClassLabel,
  getTicketPricing,
  getUnitLabel,
  showsSeatClass,
  showsTicketCount,
  showsTimeField,
} from '../utils/pricing';
import { formatDisplayTime } from '../utils/timeFormat';
import { getTodayIstIsoDate, isTicketExpired } from '../utils/expiry';
import {
  buildSeekerWhatsAppHref,
  formatDisplayDate,
  formatSeatPrefBadge,
  getSeatPrefFieldLabel,
} from '../utils/whatsappLinks';
import { buildTicketPath } from '../utils/ticketSlug';
import './TicketSeekerScreen.css';

const SEEKER_FILTER_MODES = ['all', 'train', 'bus', 'cab', 'movie', 'event', 'hotel', 'voucher'];

const MODE_SEARCH_META = {
  all: {
    label: 'all',
    heroLead: 'catch any',
    heroAccent: 'available ticket',
    heroSubtitle:
      'browse live trains, buses, cabs, movies, events, stays & vouchers — connect directly on whatsapp.',
    fromLabel: 'from / city / brand',
    fromPlaceholder: 'e.g. Delhi, Hyderabad, PVR, Amazon',
    toLabel: 'to / venue / valid where',
    toPlaceholder: 'e.g. Mumbai, Manali, Bengaluru',
  },
  train: {
    label: 'trains',
    heroLead: 'catch an',
    heroAccent: 'available train ticket',
    heroSubtitle: 'filter by route or travel date and message the seller directly on whatsapp.',
    fromLabel: 'from station',
    fromPlaceholder: 'e.g. NDLS, PGW, Secunderabad',
    toLabel: 'to station',
    toPlaceholder: 'e.g. MMCT, HWH, Bengaluru',
  },
  bus: {
    label: 'buses',
    heroLead: 'catch an',
    heroAccent: 'available bus ticket',
    heroSubtitle: 'find spare sleeper or volvo seats and connect directly on whatsapp.',
    fromLabel: 'boarding city',
    fromPlaceholder: 'e.g. Chandigarh, Delhi, Hyderabad',
    toLabel: 'dropping city',
    toPlaceholder: 'e.g. Manali, Jaipur, Bengaluru',
  },
  cab: {
    label: 'cabs',
    heroLead: 'join a',
    heroAccent: 'shared cab or carpool',
    heroSubtitle: 'find spare cab, airport drop, or group trip seats across india and connect on whatsapp.',
    fromLabel: 'pickup point / city',
    fromPlaceholder: 'e.g. Delhi, Mumbai, Bengaluru',
    toLabel: 'drop city / airport',
    toPlaceholder: 'e.g. Jaipur, Pune, IGI Airport',
  },
  movie: {
    label: 'movies',
    heroLead: 'grab an',
    heroAccent: 'extra movie ticket',
    heroSubtitle: 'catch spare cinema, fdfs fan show, or live screening seats near you on whatsapp.',
    fromLabel: 'city / area',
    fromPlaceholder: 'e.g. Delhi, Hyderabad, Jalandhar',
    toLabel: 'theatre / mall / screen',
    toPlaceholder: 'e.g. PVR, INOX, Cinepolis',
  },
  event: {
    label: 'events',
    heroLead: 'catch a',
    heroAccent: 'live event pass',
    heroSubtitle: 'find spare concert, match, workshop, or fest passes and message hosts directly on whatsapp.',
    fromLabel: 'city / area',
    fromPlaceholder: 'e.g. Chandigarh, Delhi, Mumbai',
    toLabel: 'venue / arena / hall',
    toPlaceholder: 'e.g. Stadium, Arena, Expo Hall',
  },
  hotel: {
    label: 'hotels',
    heroLead: 'book a',
    heroAccent: 'prepaid hotel stay',
    heroSubtitle: 'take over transferable hotel, resort, villa, or airbnb stays directly on whatsapp.',
    fromLabel: 'city / location',
    fromPlaceholder: 'e.g. Manali, Goa, Shimla, Delhi',
    toLabel: 'property / area',
    toPlaceholder: 'e.g. Old Manali, Baga Beach',
  },
  voucher: {
    label: 'vouchers',
    heroLead: 'grab an',
    heroAccent: 'unused voucher deal',
    heroSubtitle: 'find unused brand gift cards, coupons, lounge passes, and game redeem codes on whatsapp.',
    fromLabel: 'brand / platform',
    fromPlaceholder: 'e.g. BookMyShow, Amazon, Play',
    toLabel: 'valid where / online',
    toPlaceholder: 'e.g. Pan-India Online, PVR',
  },
};

async function fetchPlaceSuggestions(mode, value) {
  if (mode !== 'train') {
    return [];
  }
  if (value.trim().length < 2) {
    return [];
  }
  return searchStations(value, 6);
}

function SeekerFareSummary({ ticket }) {
  const { sellingPrice, originalPrice, hasDiscount } = getTicketPricing(ticket);

  if (!sellingPrice) {
    return <p className="st-val st-fare">—</p>;
  }

  const fareSuffix = getFarePerSuffix(ticket?.mode);

  return (
    <div className="st-fare-block">
      <p className="st-val st-fare">
        <span className="st-selling-price">₹{sellingPrice}</span>
        {hasDiscount ? (
          <span className="st-original-strike">₹{originalPrice}</span>
        ) : null}
        {fareSuffix ? <span className="st-per-ticket">{fareSuffix}</span> : null}
      </p>
    </div>
  );
}

function TicketSeekerScreen({
  currentUser,
  activeMode = 'all',
  onModeChange,
  onOpenTicket,
  onAuthenticated,
  onSignOut,
  onSwitchPath,
  onBackHome,
}) {
  const modeFilter = MODE_SEARCH_META[activeMode] ? activeMode : 'all';
  const [fromQuery, setFromQuery] = useState('');
  const [toQuery, setToQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [fromSuggestions, setFromSuggestions] = useState([]);
  const [toSuggestions, setToSuggestions] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userVotes, setUserVotes] = useState({});
  const [loadedVoteUserId, setLoadedVoteUserId] = useState('');
  const [dislikeTicket, setDislikeTicket] = useState(null);
  const [votingTicketId, setVotingTicketId] = useState('');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pendingVote, setPendingVote] = useState(null);
  const [shareTicket, setShareTicket] = useState(null);
  const [safetyTicket, setSafetyTicket] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const authUserId = currentUser?.authUserId || '';
  const effectiveUserVotes = useMemo(
    () => (authUserId && loadedVoteUserId === authUserId ? userVotes : {}),
    [authUserId, loadedVoteUserId, userVotes],
  );

  const todayIso = getTodayIstIsoDate(nowMs);
  const modeMeta = MODE_SEARCH_META[modeFilter];

  useEffect(() => {
    const syncNow = () => {
      if (document.visibilityState === 'visible') {
        setNowMs(Date.now());
      }
    };
    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        setNowMs(Date.now());
      }
    }, 30000);
    window.addEventListener('focus', syncNow);
    document.addEventListener('visibilitychange', syncNow);
    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', syncNow);
      document.removeEventListener('visibilitychange', syncNow);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadActivePublicTickets()
      .then((ticketRows) => {
        if (!cancelled) {
          setTickets(ticketRows);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!authUserId) return undefined;

    loadMyTicketVotes(authUserId).then((voteMap) => {
      if (!cancelled) {
        setUserVotes(voteMap);
        setLoadedVoteUserId(authUserId);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [authUserId]);

  const applyLikeToggle = async (ticketId, voterAuthId) => {
    const prevVote = effectiveUserVotes[ticketId]?.voteType || null;
    setVotingTicketId(ticketId);

    if (prevVote === 'like') {
      const res = await removeTicketVote({ ticketId, authUserId: voterAuthId });
      setVotingTicketId('');
      if (!res.ok) return;

      setUserVotes((prev) => {
        const next = { ...prev };
        delete next[ticketId];
        return next;
      });
      setTickets((prev) =>
        prev.map((item) =>
          item.id === ticketId
            ? { ...item, likesCount: Math.max(0, (item.likesCount || 0) - 1) }
            : item,
        ),
      );
      return;
    }

    const res = await submitTicketVote({
      ticketId,
      authUserId: voterAuthId,
      voteType: 'like',
    });
    setVotingTicketId('');
    if (!res.ok) return;

    if (dislikeTicket?.id === ticketId) {
      setDislikeTicket(null);
    }

    setUserVotes((prev) => ({
      ...prev,
      [ticketId]: { voteType: 'like', reason: '' },
    }));
    setTickets((prev) =>
      prev.map((item) => {
        if (item.id !== ticketId) return item;
        return {
          ...item,
          likesCount: (item.likesCount || 0) + 1,
          dislikesCount:
            prevVote === 'dislike'
              ? Math.max(0, (item.dislikesCount || 0) - 1)
              : item.dislikesCount || 0,
        };
      }),
    );
  };

  const handleLikeClick = (ticket) => {
    if (!authUserId) {
      setPendingVote({ ticket, voteType: 'like' });
      setShowAuthModal(true);
      return;
    }
    applyLikeToggle(ticket.id, authUserId);
  };

  const handleDislikeClick = async (ticket) => {
    if (!authUserId) {
      setPendingVote({ ticket, voteType: 'dislike' });
      setShowAuthModal(true);
      return;
    }

    const prevVote = effectiveUserVotes[ticket.id]?.voteType || null;
    if (prevVote === 'dislike') {
      setVotingTicketId(ticket.id);
      const res = await removeTicketVote({
        ticketId: ticket.id,
        authUserId,
      });
      setVotingTicketId('');
      if (!res.ok) return;

      setUserVotes((prev) => {
        const next = { ...prev };
        delete next[ticket.id];
        return next;
      });
      setTickets((prev) =>
        prev.map((item) =>
          item.id === ticket.id
            ? {
                ...item,
                dislikesCount: Math.max(0, (item.dislikesCount || 0) - 1),
              }
            : item,
        ),
      );
      return;
    }

    setDislikeTicket(ticket);
  };

  const handleSubmitDislike = async (selectedReason, noteText) => {
    if (!dislikeTicket || !authUserId) {
      return { ok: false, error: 'sign in required to submit feedback.' };
    }

    const ticket = dislikeTicket;
    const prevVote = effectiveUserVotes[ticket.id]?.voteType || null;
    setVotingTicketId(ticket.id);

    const res = await submitTicketVote({
      ticketId: ticket.id,
      authUserId,
      voteType: 'dislike',
      reason: selectedReason,
      note: noteText,
    });
    setVotingTicketId('');

    if (!res.ok) {
      return {
        ok: false,
        error: res.error || 'could not submit feedback.',
      };
    }

    setUserVotes((prev) => ({
      ...prev,
      [ticket.id]: { voteType: 'dislike', reason: selectedReason },
    }));
    setTickets((prev) =>
      res.hidden
        ? prev.filter((item) => item.id !== ticket.id)
        : prev.map((item) => {
            if (item.id !== ticket.id) return item;
            return {
              ...item,
              dislikesCount: (item.dislikesCount || 0) + 1,
              likesCount:
                prevVote === 'like'
                  ? Math.max(0, (item.likesCount || 0) - 1)
                  : item.likesCount || 0,
            };
          }),
    );
    setDislikeTicket(null);
    return { ok: true };
  };

  const handleStationInput = async (field, value) => {
    if (field === 'from') {
      setFromQuery(value);
    } else {
      setToQuery(value);
    }

    const matches = await fetchPlaceSuggestions(modeFilter, value);
    if (field === 'from') {
      setFromSuggestions(matches);
    } else {
      setToSuggestions(matches);
    }
  };

  const handleSwapRoute = () => {
    setFromQuery(toQuery);
    setToQuery(fromQuery);
    setFromSuggestions([]);
    setToSuggestions([]);
  };

  const handleClearFilters = () => {
    setFromQuery('');
    setToQuery('');
    setDateFilter('');
    setFromSuggestions([]);
    setToSuggestions([]);
  };

  const handleRefresh = async () => {
    setLoading(true);
    try {
      const rows = await loadActivePublicTickets();
      setTickets(rows);
    } finally {
      setLoading(false);
    }
  };

  const liveTickets = useMemo(
    () => tickets.filter((ticket) => !isTicketExpired(ticket, nowMs)),
    [tickets, nowMs],
  );

  const modeCounts = useMemo(() => {
    const counts = { all: liveTickets.length };
    for (const key of SEEKER_FILTER_MODES) {
      if (key !== 'all') counts[key] = 0;
    }
    for (const ticket of liveTickets) {
      const m = String(ticket?.mode || '').toLowerCase();
      if (m && Object.prototype.hasOwnProperty.call(counts, m)) {
        counts[m] += 1;
      }
    }
    return counts;
  }, [liveTickets]);

  const otherAvailableModes = useMemo(
    () =>
      SEEKER_FILTER_MODES.filter(
        (key) => key !== 'all' && key !== modeFilter && (modeCounts[key] || 0) > 0,
      ),
    [modeCounts, modeFilter],
  );

  const filteredTickets = useMemo(() => {
    const matched = [];
    for (const ticket of liveTickets) {
      if (modeFilter !== 'all' && ticket.mode !== modeFilter) continue;
      if (dateFilter && ticket.date !== dateFilter) continue;

      const routeEval = evaluateTicketMatch(ticket, fromQuery, toQuery);
      if (!routeEval.matched) continue;

      matched.push({ ...ticket, matchType: routeEval.matchType });
    }

    return matched.sort((a, b) => {
      if (a.matchType === b.matchType) return 0;
      return a.matchType === 'direct' ? -1 : 1;
    });
  }, [liveTickets, modeFilter, fromQuery, toQuery, dateFilter]);

  const hasActiveFilters =
    fromQuery.trim() !== '' ||
    toQuery.trim() !== '' ||
    dateFilter !== '';

  return (
    <div className="seeker-screen">
      <AppNavbar
        variant="seeker"
        currentUser={currentUser}
        onSwitchPath={onSwitchPath}
        onSignOut={onSignOut}
        onBackHome={onBackHome}
      />

      <main className="seeker-main">
        <div className="seeker-browse-wrap">
          <div className="seeker-page-head">
            <h1 className="seeker-title">
              {modeMeta.heroLead || 'catch an'}{' '}
              <span className="seeker-title-accent">
                {modeMeta.heroAccent || 'available ticket'}
              </span>
            </h1>
            <p className="seeker-subtitle">
              {modeMeta.heroSubtitle ||
                'choose your category, enter your details & connect directly on whatsapp.'}
            </p>
          </div>

            <div className="search-system-wrap">
              <div className="search-mode-dock is-eight-modes">
                <div
                  className="search-mode-bar"
                  role="tablist"
                  aria-label="Category mode filter"
                  style={{
                    '--mode-count': SEEKER_FILTER_MODES.length,
                    '--mode-index': Math.max(
                      0,
                      SEEKER_FILTER_MODES.indexOf(modeFilter),
                    ),
                  }}
                >
                  {SEEKER_FILTER_MODES.map((key) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={modeFilter === key}
                      className={`search-mode-btn ${modeFilter === key ? 'is-active' : ''}`}
                      onClick={(event) => {
                        event.currentTarget?.scrollIntoView?.({
                          behavior: 'smooth',
                          inline: 'center',
                          block: 'nearest',
                        });
                        onModeChange?.(key);
                        setFromSuggestions([]);
                        setToSuggestions([]);
                      }}
                    >
                      <span className="search-mode-icon-wrap" aria-hidden="true">
                        <TravelModeIllustration
                          mode={key}
                          active={modeFilter === key}
                        />
                      </span>
                      <span className="search-mode-label">
                        {MODE_SEARCH_META[key].label}
                      </span>
                    </button>
                  ))}
                  <span className="search-mode-active-slot" aria-hidden="true">
                    <span className="search-mode-active-bar" />
                  </span>
                </div>
              </div>

              <section className="seeker-search-widget" aria-label="Search tickets">

              <div className="search-fields-box">
                <div
                  className={`search-route-pair ${
                    isSwappableRouteMode(modeFilter) ? '' : 'is-no-swap'
                  }`}
                >
                  <div className="search-cell search-ac-wrap">
                    <label className="search-cell-label" htmlFor="seekerFrom">
                      {modeMeta.fromLabel}
                    </label>
                    <input
                      id="seekerFrom"
                      type="text"
                      className="search-cell-input"
                      value={fromQuery}
                      onChange={(e) => handleStationInput('from', e.target.value)}
                      onBlur={() => setTimeout(() => setFromSuggestions([]), 160)}
                      placeholder={modeMeta.fromPlaceholder}
                      autoComplete="off"
                    />
                    {fromSuggestions.length > 0 ? (
                      <div className="search-ac-menu" role="listbox">
                        {fromSuggestions.map((st) => (
                          <button
                            key={st.code}
                            type="button"
                            className="search-ac-item"
                            onMouseDown={() => {
                              setFromQuery(st.label);
                              setFromSuggestions([]);
                            }}
                          >
                            <span className="search-ac-name">{st.name}</span>
                            <span className="search-ac-code">{st.code}</span>
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  {isSwappableRouteMode(modeFilter) ? (
                    <button
                      type="button"
                      className="search-swap-btn"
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

                  <div className="search-cell search-ac-wrap">
                    <label className="search-cell-label" htmlFor="seekerTo">
                      {modeMeta.toLabel}
                    </label>
                    <input
                      id="seekerTo"
                      type="text"
                      className="search-cell-input"
                      value={toQuery}
                      onChange={(e) => handleStationInput('to', e.target.value)}
                      onBlur={() => setTimeout(() => setToSuggestions([]), 160)}
                      placeholder={modeMeta.toPlaceholder}
                      autoComplete="off"
                    />
                    {toSuggestions.length > 0 ? (
                      <div className="search-ac-menu" role="listbox">
                        {toSuggestions.map((st) => (
                          <button
                            key={st.code}
                            type="button"
                            className="search-ac-item"
                            onMouseDown={() => {
                              setToQuery(st.label);
                              setToSuggestions([]);
                            }}
                          >
                            <span className="search-ac-name">{st.name}</span>
                            <span className="search-ac-code">{st.code}</span>
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="search-cell search-date-cell">
                  <label className="search-cell-label" htmlFor="seekerDate">
                    {getScheduleLabels(modeFilter).dateLabel}
                  </label>
                  <input
                    id="seekerDate"
                    type="date"
                    min={todayIso}
                    className="search-cell-input"
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                  />
                </div>
              </div>

              <div className="search-footer-bar">
                <div className="search-stats-wrap">
                  <span className="search-count-text">
                    {loading
                      ? 'checking live tickets...'
                      : `${filteredTickets.length} ${
                          filteredTickets.length === 1 ? 'ticket' : 'tickets'
                        } found`}
                  </span>
                  {hasActiveFilters ? (
                    <button
                      type="button"
                      className="search-reset-btn"
                      onClick={handleClearFilters}
                    >
                      clear filters
                    </button>
                  ) : null}
                </div>

                <button
                  type="button"
                  className="search-refresh-cta"
                  onClick={handleRefresh}
                >
                  <span>refresh live seats</span>
                  <span className="search-cta-circle" aria-hidden="true">
                    <SharpArrow className="search-cta-arrow search-cta-arrow-primary" />
                    <SharpArrow className="search-cta-arrow search-cta-arrow-secondary" />
                  </span>
                </button>
              </div>
              </section>
            </div>

            <section className="seeker-results-section" aria-label="Available tickets">
              {loading ? (
                <div className="seeker-empty-card">
                  <p className="seeker-empty-text">loading available tickets...</p>
                </div>
              ) : filteredTickets.length === 0 ? (
                <div className="seeker-empty-card">
                  <h2 className="seeker-empty-title">
                    {hasActiveFilters
                      ? 'no matching tickets on this route yet'
                      : modeFilter === 'all'
                        ? 'no live tickets posted yet'
                        : `no live ${modeMeta.label} tickets yet`}
                  </h2>
                  <p className="seeker-empty-text">
                    {hasActiveFilters
                      ? 'try clearing filters to check other available listings.'
                      : otherAvailableModes.length > 0
                        ? 'listings update in real time as hosts post — explore active categories below or check back shortly.'
                        : 'listings update in real time as hosts post — check back shortly or switch category.'}
                  </p>
                  {hasActiveFilters ? (
                    <div className="seeker-empty-actions">
                      <button
                        type="button"
                        className="seeker-outline-btn"
                        onClick={handleClearFilters}
                      >
                        clear filters
                      </button>
                    </div>
                  ) : otherAvailableModes.length > 0 ? (
                    <div className="seeker-empty-actions">
                      <button
                        type="button"
                        className="seeker-outline-btn"
                        onClick={() => onModeChange?.('all')}
                      >
                        browse all
                      </button>
                      {otherAvailableModes.map((otherKey) => (
                        <button
                          key={otherKey}
                          type="button"
                          className="seeker-outline-btn"
                          onClick={() => onModeChange?.(otherKey)}
                        >
                          {MODE_SEARCH_META[otherKey].label}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="seeker-cards-grid">
                  {filteredTickets.map((ticket) => {
                    const ticketPricing = getTicketPricing(ticket);
                    const unitLabel = getUnitLabel(ticket.mode);
                    const routeLabels = getRouteCardLabels(ticket.mode);
                    const showSeatClass = showsSeatClass(ticket.mode);
                    const showCount = showsTicketCount(ticket.mode);
                    const showTime = showsTimeField(ticket.mode);
                    const fareLabel = getFareLabel(ticket.mode);
                    const seatPref = formatSeatPrefBadge(ticket.seatPreference, ticket.mode);
                    const seatPrefLabel = getSeatPrefFieldLabel(ticket.mode);
                    return (
                    <article key={ticket.id} className="seeker-ticket-card">
                      <div
                        className={`seeker-ticket-body ${
                          isSwappableRouteMode(ticket.mode) ? '' : 'is-no-route'
                        }`}
                      >
                        <div className="seeker-card-top">
                          <div className="seeker-card-pills">
                            <span className="st-mode-pill">{ticket.mode}</span>
                            {ticketPricing.hasDiscount ? (
                              <DiscountBadge
                                savings={ticketPricing.savings}
                                discountPercent={ticketPricing.discountPercent}
                              />
                            ) : null}
                            {ticket.matchType === 'direct' ? (
                              <span className="st-match-pill is-direct">direct match</span>
                            ) : ticket.matchType === 'via' ? (
                              <span className="st-match-pill is-via">passes via route</span>
                            ) : null}
                          </div>
                          {ticket.availability === 'on hold' ? (
                            <span className="st-hold-pill">on hold</span>
                          ) : (
                            <span className="st-avail-pill">available</span>
                          )}
                        </div>

                        <h2 className="st-service-name">
                          <a
                            href={buildTicketPath(ticket)}
                            className="st-service-link"
                            onClick={(e) => {
                              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                e.preventDefault();
                                onOpenTicket?.(ticket);
                              }
                            }}
                          >
                            {ticket.serviceName}
                          </a>
                        </h2>

                        {isSwappableRouteMode(ticket.mode) ? (
                          <div className="st-route-box">
                            <div className="st-city">
                              <span className="st-label">{routeLabels.from}</span>
                              <strong className="st-city-name">{ticket.from}</strong>
                              {ticket.boardingPoint ? (
                                <span className="st-city-point">
                                  boarding · {ticket.boardingPoint}
                                </span>
                              ) : null}
                            </div>
                            <span className="st-arrow" aria-hidden="true">
                              <SharpArrow className="st-arrow-icon" />
                            </span>
                            <div className="st-city st-city-right">
                              <span className="st-label">{routeLabels.to}</span>
                              <strong className="st-city-name">{ticket.to}</strong>
                              {ticket.droppingPoint ? (
                                <span className="st-city-point">
                                  dropping · {ticket.droppingPoint}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        ) : null}

                        <div className="st-details-grid">
                          {!isSwappableRouteMode(ticket.mode) ? (
                            <>
                              <div>
                                <span className="st-label">{routeLabels.from}</span>
                                <p className="st-val">{ticket.from}</p>
                              </div>
                              <div>
                                <span className="st-label">{routeLabels.to}</span>
                                <p className="st-val">{ticket.to}</p>
                              </div>
                            </>
                          ) : null}
                          <div>
                            <span className="st-label">
                              {getScheduleLabels(ticket.mode).dateLabel}
                            </span>
                            <p className="st-val">{formatDisplayDate(ticket.date)}</p>
                          </div>
                          {showTime ? (
                            <div>
                              <span className="st-label">
                                {getScheduleLabels(ticket.mode).timeLabel}
                              </span>
                              <p className="st-val">
                                {formatDisplayTime(ticket.departureTime)}
                              </p>
                            </div>
                          ) : null}
                          {ticket.mode === 'train' ? (
                            <div>
                              <span className="st-label">ticket status</span>
                              <p className="st-val">{ticket.status}</p>
                            </div>
                          ) : null}
                          {showCount ? (
                            <div>
                              <span className="st-label">{unitLabel}s available</span>
                              <p className="st-val">
                                {formatTicketCount(ticketPricing.ticketCount, ticket.mode)}
                              </p>
                            </div>
                          ) : null}
                          {!showSeatClass ? (
                            <>
                              <div>
                                <span className="st-label">{fareLabel}</span>
                                <SeekerFareSummary ticket={ticket} />
                              </div>
                              {seatPref ? (
                                <div className="st-detail-full">
                                  <span className="st-label">{seatPrefLabel}</span>
                                  <p className="st-val">{seatPref}</p>
                                </div>
                              ) : null}
                            </>
                          ) : (
                            <>
                              <div>
                                <span className="st-label">{getSeatClassLabel(ticket.mode)}</span>
                                <p className="st-val">{ticket.seatClass}</p>
                              </div>
                              {seatPref ? (
                                <div>
                                  <span className="st-label">{seatPrefLabel}</span>
                                  <p className="st-val">{seatPref}</p>
                                </div>
                              ) : null}
                              <div
                                className={
                                  ticket.mode === 'train' ||
                                  seatPref ||
                                  !showCount ||
                                  !showTime
                                    ? undefined
                                    : 'st-detail-full'
                                }
                              >
                                <span className="st-label">{fareLabel}</span>
                                <SeekerFareSummary ticket={ticket} />
                              </div>
                            </>
                          )}
                        </div>

                        {ticket.notes ? (
                          <p className="st-notes">{ticket.notes}</p>
                        ) : null}
                      </div>

                      <div className="st-tear-row" aria-hidden="true">
                        <span className="st-notch st-notch-left" />
                        <span className="st-dash" />
                        <span className="st-notch st-notch-right" />
                      </div>

                      <div className="st-stub">
                        <div className="st-host-meta">
                          <span
                            className="st-phone-text"
                            title={`hosted by ${ticket.hostName || 'Verified Traveler'}`}
                          >
                            hosted by {ticket.hostName || 'Verified Traveler'}
                          </span>
                          {ticket.whatsappVerified === true ? (
                            <VerifiedSellerBadge variant="stamp" />
                          ) : null}
                        </div>

                        <div className="st-stub-actions">
                          <a
                            href={buildSeekerWhatsAppHref(ticket)}
                            target="_blank"
                            rel="noreferrer"
                            className="st-wa-cta"
                            onClick={(event) => {
                              event.preventDefault();
                              setSafetyTicket(ticket);
                            }}
                          >
                            <span>message on whatsapp</span>
                            <span className="st-wa-circle" aria-hidden="true">
                              <SharpArrow className="st-wa-arrow st-wa-arrow-primary" />
                              <SharpArrow className="st-wa-arrow st-wa-arrow-secondary" />
                            </span>
                          </a>

                          <div className="st-vote-group" role="group" aria-label="Rate this listing">
                            <button
                              type="button"
                              disabled={votingTicketId === ticket.id}
                              className={`st-vote-btn is-like ${
                                effectiveUserVotes[ticket.id]?.voteType === 'like'
                                  ? 'is-active'
                                  : ''
                              }`}
                              onClick={() => handleLikeClick(ticket)}
                              aria-pressed={
                                effectiveUserVotes[ticket.id]?.voteType === 'like'
                              }
                              title="Helpful / genuine listing"
                            >
                              <ThumbsUp size={13} strokeWidth={2.2} />
                              <span>{ticket.likesCount || 0}</span>
                            </button>
                            <button
                              type="button"
                              disabled={votingTicketId === ticket.id}
                              className={`st-vote-btn is-dislike ${
                                effectiveUserVotes[ticket.id]?.voteType === 'dislike'
                                  ? 'is-active'
                                  : ''
                              }`}
                              onClick={() => handleDislikeClick(ticket)}
                              aria-pressed={
                                effectiveUserVotes[ticket.id]?.voteType === 'dislike'
                              }
                              title="Flag / report an issue with this listing"
                              aria-label="Flag listing"
                            >
                              <Flag size={13} strokeWidth={2.2} />
                              <span>{ticket.dislikesCount || 0}</span>
                            </button>
                            <button
                              type="button"
                              className="st-vote-btn is-share"
                              onClick={() => setShareTicket(ticket)}
                              aria-label="Share with friends or family"
                              title="Share with friends or family"
                            >
                              <Share2 size={13} strokeWidth={2.2} />
                              <span className="st-share-label">share</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
      </main>

      <HostAuthModal
        open={showAuthModal}
        intent="vote"
        onClose={() => {
          setShowAuthModal(false);
          setPendingVote(null);
        }}
        onAuthenticated={(user) => {
          onAuthenticated?.(user);
          setShowAuthModal(false);
          const nextAuthId = user?.authUserId || '';
          if (pendingVote && nextAuthId) {
            if (pendingVote.voteType === 'like') {
              applyLikeToggle(pendingVote.ticket.id, nextAuthId);
            } else {
              setDislikeTicket(pendingVote.ticket);
            }
          }
          setPendingVote(null);
        }}
      />

      <DislikeReasonModal
        key={dislikeTicket?.id || 'closed'}
        ticket={dislikeTicket}
        submitting={Boolean(dislikeTicket && votingTicketId === dislikeTicket.id)}
        onClose={() => setDislikeTicket(null)}
        onSubmit={handleSubmitDislike}
      />

      <ShareTicketModal
        key={shareTicket?.id || 'share-closed'}
        ticket={shareTicket}
        onClose={() => setShareTicket(null)}
      />

      <SeekerSafetyModal
        ticket={safetyTicket}
        onClose={() => setSafetyTicket(null)}
      />
    </div>
  );
}

export default TicketSeekerScreen;
