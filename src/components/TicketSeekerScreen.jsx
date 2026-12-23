import { useEffect, useMemo, useState } from 'react';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import AppNavbar from './AppNavbar';
import HostAuthModal from './HostAuthModal';
import SharpArrow from './SharpArrow';
import VerifiedSellerBadge from './VerifiedSellerBadge';
import DiscountBadge from './DiscountBadge';
import { TravelModeIllustration } from './TravelModeIcon';
import { loadActivePublicTickets } from '../data/ticketsStore';
import {
  DISLIKE_REASONS,
  loadMyTicketVotes,
  removeTicketVote,
  submitTicketVote,
} from '../data/votesStore';
import { evaluateTicketMatch } from '../utils/routeMatcher';
import { searchStations } from '../utils/railwayLookup';
import { formatTicketCount, getTicketPricing } from '../utils/pricing';
import { formatDisplayTime } from '../utils/timeFormat';
import './TicketSeekerScreen.css';

const SEEKER_FILTER_MODES = ['train', 'bus', 'cab', 'movie', 'event', 'hotel'];

const MODE_SEARCH_META = {
  train: {
    label: 'trains',
    fromLabel: 'from station',
    fromPlaceholder: 'search station (e.g. PGW, Jalandhar)',
    toLabel: 'to station',
    toPlaceholder: 'search station (e.g. NDLS, TATA)',
  },
  bus: {
    label: 'buses',
    fromLabel: 'boarding city',
    fromPlaceholder: 'e.g. Chandigarh, Delhi',
    toLabel: 'dropping city',
    toPlaceholder: 'e.g. Manali, Jaipur',
  },
  cab: {
    label: 'cabs',
    fromLabel: 'pickup point / city',
    fromPlaceholder: 'e.g. LPU Gate, Jalandhar',
    toLabel: 'drop city / airport',
    toPlaceholder: 'e.g. Delhi Airport, Chandigarh',
  },
  movie: {
    label: 'movies',
    fromLabel: 'city / area',
    fromPlaceholder: 'e.g. Jalandhar, Ludhiana',
    toLabel: 'theatre / mall',
    toPlaceholder: 'e.g. PVR Curo, MBD Neopolis',
  },
  event: {
    label: 'events',
    fromLabel: 'city / area',
    fromPlaceholder: 'e.g. Chandigarh, Delhi NCR',
    toLabel: 'venue / festival',
    toPlaceholder: 'e.g. Concert, IPL, Esports',
  },
  hotel: {
    label: 'hotels',
    fromLabel: 'city / destination',
    fromPlaceholder: 'e.g. Manali, Goa, Shimla',
    toLabel: 'property / area',
    toPlaceholder: 'e.g. Mall Road, North Goa',
  },
};

function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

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

function formatSeatPrefBadge(pref) {
  if (pref === 'female') return 'female seat only';
  if (pref === 'male') return 'male seat only';
  return '';
}

function buildWhatsAppHref(ticket) {
  const seatPrefBadge = formatSeatPrefBadge(ticket.seatPreference);
  const pricing = getTicketPricing(ticket);
  const text = [
    `Hi ${ticket.hostName || ''}!`,
    `I saw your ${ticket.mode} ticket (${formatTicketCount(pricing.ticketCount)}) on catch your ticket:`,
    `${ticket.serviceName}`,
    ticket.boardingPoint
      ? `From: ${ticket.from} (Boarding: ${ticket.boardingPoint})`
      : `From: ${ticket.from}`,
    ticket.droppingPoint
      ? `To: ${ticket.to} (Dropping: ${ticket.droppingPoint})`
      : `To: ${ticket.to}`,
    `Date: ${formatDisplayDate(ticket.date)}`,
    ticket.departureTime
      ? `Time: ${formatDisplayTime(ticket.departureTime)}`
      : null,
    ticket.seatClass ? `Class/Seat: ${ticket.seatClass}` : null,
    ticket.mode === 'train' && ticket.status ? `Status: ${ticket.status}` : null,
    seatPrefBadge ? `Seat For: ${seatPrefBadge}` : null,
    pricing.sellingPrice
      ? `Fare: ₹${pricing.sellingPrice} / ticket${
          pricing.hasDiscount
            ? ` (Original ₹${pricing.originalPrice}, ${pricing.discountPercent}% off)`
            : ''
        }`
      : null,
    '',
    'Is this ticket still available?',
  ]
    .filter(Boolean)
    .join('\n');

  return `https://wa.me/91${ticket.phone}?text=${encodeURIComponent(text)}`;
}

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

  return (
    <div className="st-fare-block">
      <p className="st-val st-fare">
        <span className="st-selling-price">₹{sellingPrice}</span>
        {hasDiscount ? (
          <span className="st-original-strike">₹{originalPrice}</span>
        ) : null}
        <span className="st-per-ticket">/ ticket</span>
      </p>
    </div>
  );
}

function TicketSeekerScreen({
  currentUser,
  onAuthenticated,
  onSignOut,
  onSwitchPath,
  onBackHome,
}) {
  const [modeFilter, setModeFilter] = useState('train');
  const [fromQuery, setFromQuery] = useState('');
  const [toQuery, setToQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [fromSuggestions, setFromSuggestions] = useState([]);
  const [toSuggestions, setToSuggestions] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userVotes, setUserVotes] = useState({});
  const [loadedVoteUserId, setLoadedVoteUserId] = useState('');
  const [dislikeTargetId, setDislikeTargetId] = useState('');
  const [dislikeReason, setDislikeReason] = useState('');
  const [dislikeNote, setDislikeNote] = useState('');
  const [voteError, setVoteError] = useState('');
  const [votingTicketId, setVotingTicketId] = useState('');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pendingVote, setPendingVote] = useState(null);

  const authUserId = currentUser?.authUserId || '';
  const effectiveUserVotes = useMemo(
    () => (authUserId && loadedVoteUserId === authUserId ? userVotes : {}),
    [authUserId, loadedVoteUserId, userVotes],
  );

  const todayIso = getTodayIsoDate();
  const modeMeta = MODE_SEARCH_META[modeFilter];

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
    setVoteError('');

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
    if (!res.ok) {
      setVoteError(res.error || 'could not save your vote.');
      return;
    }

    if (dislikeTargetId === ticketId) {
      setDislikeTargetId('');
      setDislikeReason('');
      setDislikeNote('');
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
      setPendingVote({ ticketId: ticket.id, voteType: 'like' });
      setShowAuthModal(true);
      return;
    }
    applyLikeToggle(ticket.id, authUserId);
  };

  const handleDislikeClick = async (ticket) => {
    if (!authUserId) {
      setPendingVote({ ticketId: ticket.id, voteType: 'dislike' });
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

    if (dislikeTargetId === ticket.id) {
      setDislikeTargetId('');
      setDislikeReason('');
      setDislikeNote('');
      setVoteError('');
      return;
    }

    setDislikeTargetId(ticket.id);
    setDislikeReason('');
    setDislikeNote('');
    setVoteError('');
  };

  const handleSubmitDislike = async (ticket) => {
    if (!authUserId) {
      setPendingVote({ ticketId: ticket.id, voteType: 'dislike' });
      setShowAuthModal(true);
      return;
    }
    if (!dislikeReason) {
      setVoteError('please choose a reason before submitting.');
      return;
    }

    const prevVote = effectiveUserVotes[ticket.id]?.voteType || null;
    setVotingTicketId(ticket.id);
    setVoteError('');

    const res = await submitTicketVote({
      ticketId: ticket.id,
      authUserId,
      voteType: 'dislike',
      reason: dislikeReason,
      note: dislikeNote,
    });
    setVotingTicketId('');

    if (!res.ok) {
      setVoteError(res.error || 'could not submit feedback.');
      return;
    }

    setUserVotes((prev) => ({
      ...prev,
      [ticket.id]: { voteType: 'dislike', reason: dislikeReason },
    }));
    setTickets((prev) =>
      prev.map((item) => {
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
    setDislikeTargetId('');
    setDislikeReason('');
    setDislikeNote('');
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

  const filteredTickets = useMemo(() => {
    const matched = [];
    for (const ticket of tickets) {
      if (ticket.mode !== modeFilter) continue;
      if (dateFilter && ticket.date !== dateFilter) continue;

      const routeEval = evaluateTicketMatch(ticket, fromQuery, toQuery);
      if (!routeEval.matched) continue;

      matched.push({ ...ticket, matchType: routeEval.matchType });
    }

    return matched.sort((a, b) => {
      if (a.matchType === b.matchType) return 0;
      return a.matchType === 'direct' ? -1 : 1;
    });
  }, [tickets, modeFilter, fromQuery, toQuery, dateFilter]);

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
              catch an <span className="seeker-title-accent">available ticket</span>
            </h1>
            <p className="seeker-subtitle">
              choose your category, enter your details & connect directly on whatsapp.
            </p>
          </div>

            <div className="search-system-wrap">
              <div className="search-mode-dock is-six-modes">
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
                      onClick={() => {
                        setModeFilter(key);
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
                <div className="search-route-pair">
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
                    journey date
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
                      : `no live ${modeMeta.label} tickets posted yet`}
                  </h2>
                  <p className="seeker-empty-text">
                    {hasActiveFilters
                      ? 'try clearing filters to check other available listings.'
                      : 'hosts are adding new tickets & passes — check back shortly or switch category.'}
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
                  ) : null}
                </div>
              ) : (
                <div className="seeker-cards-grid">
                  {filteredTickets.map((ticket) => {
                    const ticketPricing = getTicketPricing(ticket);
                    return (
                    <article key={ticket.id} className="seeker-ticket-card">
                      <div className="seeker-ticket-body">
                        <div className="seeker-card-top">
                          <div className="seeker-card-pills">
                            <span className="st-mode-pill">{ticket.mode}</span>
                            {ticketPricing.hasDiscount ? (
                              <DiscountBadge
                                savings={ticketPricing.savings}
                                discountPercent={ticketPricing.discountPercent}
                              />
                            ) : null}
                            {formatSeatPrefBadge(ticket.seatPreference) ? (
                              <span className="st-pref-pill">
                                {formatSeatPrefBadge(ticket.seatPreference)}
                              </span>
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

                        <h2 className="st-service-name">{ticket.serviceName}</h2>

                        <div className="st-route-box">
                          <div className="st-city">
                            <span className="st-label">from</span>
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
                            <span className="st-label">to</span>
                            <strong className="st-city-name">{ticket.to}</strong>
                            {ticket.droppingPoint ? (
                              <span className="st-city-point">
                                dropping · {ticket.droppingPoint}
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <div className="st-details-grid">
                          <div>
                            <span className="st-label">journey date</span>
                            <p className="st-val">{formatDisplayDate(ticket.date)}</p>
                          </div>
                          <div>
                            <span className="st-label">journey time</span>
                            <p className="st-val">
                              {formatDisplayTime(ticket.departureTime)}
                            </p>
                          </div>
                          {ticket.mode === 'train' ? (
                            <div>
                              <span className="st-label">ticket status</span>
                              <p className="st-val">{ticket.status}</p>
                            </div>
                          ) : null}
                          <div>
                            <span className="st-label">tickets available</span>
                            <p className="st-val">
                              {formatTicketCount(ticketPricing.ticketCount)}
                            </p>
                          </div>
                          <div>
                            <span className="st-label">class & seat</span>
                            <p className="st-val">{ticket.seatClass}</p>
                          </div>
                          <div
                            className={
                              ticket.mode === 'train'
                                ? undefined
                                : 'st-detail-full'
                            }
                          >
                            <span className="st-label">fare (per ticket)</span>
                            <SeekerFareSummary ticket={ticket} />
                          </div>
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
                          {ticket.whatsappVerified !== false ? (
                            <VerifiedSellerBadge variant="stamp" />
                          ) : null}
                        </div>
                        <div className="st-stub-actions">
                          <a
                            href={buildWhatsAppHref(ticket)}
                            target="_blank"
                            rel="noreferrer"
                            className="st-wa-cta"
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
                              title="Report an issue with this listing"
                            >
                              <ThumbsDown size={13} strokeWidth={2.2} />
                              <span>{ticket.dislikesCount || 0}</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {dislikeTargetId === ticket.id ? (
                        <div className="st-dislike-drawer" role="region" aria-label="Dislike reason">
                          <div className="st-dislike-head">
                            <span className="st-dislike-title">
                              why are you disliking this listing?
                            </span>
                            <button
                              type="button"
                              className="st-dislike-cancel"
                              onClick={() => {
                                setDislikeTargetId('');
                                setDislikeReason('');
                                setDislikeNote('');
                                setVoteError('');
                              }}
                            >
                              cancel
                            </button>
                          </div>

                          <div className="st-reason-chips">
                            {DISLIKE_REASONS.map((opt) => (
                              <button
                                key={opt.key}
                                type="button"
                                className={`st-reason-chip ${
                                  dislikeReason === opt.key ? 'is-selected' : ''
                                }`}
                                onClick={() => {
                                  setDislikeReason(opt.key);
                                  if (voteError) setVoteError('');
                                }}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>

                          <div className="st-dislike-foot">
                            <input
                              type="text"
                              maxLength={140}
                              className="st-dislike-note"
                              value={dislikeNote}
                              onChange={(e) => setDislikeNote(e.target.value)}
                              placeholder="optional note (e.g. asked advance, wrong date)..."
                            />
                            <button
                              type="button"
                              className="st-dislike-submit"
                              disabled={votingTicketId === ticket.id}
                              onClick={() => handleSubmitDislike(ticket)}
                            >
                              {votingTicketId === ticket.id
                                ? 'saving...'
                                : 'submit'}
                            </button>
                          </div>

                          {voteError ? (
                            <p className="st-dislike-error">{voteError}</p>
                          ) : null}
                        </div>
                      ) : null}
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
              applyLikeToggle(pendingVote.ticketId, nextAuthId);
            } else {
              setDislikeTargetId(pendingVote.ticketId);
              setDislikeReason('');
              setDislikeNote('');
              setVoteError('');
            }
          }
          setPendingVote(null);
        }}
      />
    </div>
  );
}

export default TicketSeekerScreen;
