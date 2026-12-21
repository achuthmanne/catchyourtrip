import { useEffect, useMemo, useState } from 'react';
import AppNavbar from './AppNavbar';
import SharpArrow from './SharpArrow';
import { TravelModeIllustration } from './TravelModeIcon';
import { loadActivePublicTickets } from '../data/ticketsStore';
import { searchStations } from '../utils/railwayLookup';
import { searchAirports } from '../utils/flightLookup';
import './TicketSeekerScreen.css';

const MODE_SEARCH_META = {
  all: {
    label: 'all modes',
    fromLabel: 'from',
    fromPlaceholder: 'origin city or station (e.g. Jalandhar, Delhi)',
    toLabel: 'to',
    toPlaceholder: 'destination (e.g. Tatanagar, Patna)',
  },
  train: {
    label: 'train',
    fromLabel: 'from station',
    fromPlaceholder: 'search station (e.g. PGW, Jalandhar)',
    toLabel: 'to station',
    toPlaceholder: 'search station (e.g. TATA, Asansol)',
  },
  bus: {
    label: 'bus',
    fromLabel: 'boarding city',
    fromPlaceholder: 'e.g. Chandigarh, Delhi',
    toLabel: 'dropping city',
    toPlaceholder: 'e.g. Manali, Jaipur',
  },
  flight: {
    label: 'flight',
    fromLabel: 'from airport / city',
    fromPlaceholder: 'e.g. Delhi (DEL), Chandigarh',
    toLabel: 'to airport / city',
    toPlaceholder: 'e.g. Bengaluru, Hyderabad',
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

function formatShortDate(dateStr) {
  if (!dateStr) return '';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

function formatRouteTiming(prefix, time, dateStr) {
  const parts = [time, formatShortDate(dateStr)].filter(Boolean);
  return parts.length > 0 ? `${prefix} ${parts.join(' · ')}` : '';
}

function formatSeatPrefBadge(pref) {
  if (pref === 'female') return 'female seat only';
  if (pref === 'male') return 'male seat only';
  return '';
}

function buildWhatsAppHref(ticket) {
  const seatPrefBadge = formatSeatPrefBadge(ticket.seatPreference);
  const depText = formatRouteTiming('dep', ticket.departureTime, ticket.date);
  const arrText = formatRouteTiming('arr', ticket.arrivalTime, ticket.arrivalDate);
  const text = [
    `Hi ${ticket.hostName || ''}!`,
    `I saw your ${ticket.mode} ticket on catch your trip:`,
    `${ticket.serviceName}`,
    ticket.boardingPoint
      ? `From: ${ticket.from} (Boarding: ${ticket.boardingPoint})`
      : `From: ${ticket.from}`,
    ticket.droppingPoint
      ? `To: ${ticket.to} (Dropping: ${ticket.droppingPoint})`
      : `To: ${ticket.to}`,
    `Date: ${formatDisplayDate(ticket.date)}`,
    ticket.mode === 'train' || ticket.mode === 'flight'
      ? depText || arrText
        ? `Timing: ${depText || '—'} → ${arrText || '—'}`
        : null
      : ticket.departureTime
        ? `Time: ${ticket.departureTime}`
        : null,
    ticket.seatClass ? `Class/Seat: ${ticket.seatClass}` : null,
    ticket.mode === 'flight' && ticket.flightStops ? `Type: ${ticket.flightStops}` : null,
    ticket.mode === 'flight' && ticket.baggage ? `Baggage: ${ticket.baggage}` : null,
    ticket.mode === 'train' && ticket.status ? `Status: ${ticket.status}` : null,
    seatPrefBadge ? `Seat For: ${seatPrefBadge}` : null,
    ticket.price
      ? `Fare: ₹${ticket.price} (${ticket.isNegotiable ? 'Negotiable' : 'Fixed'})`
      : null,
    '',
    'Is this ticket still available?',
  ]
    .filter(Boolean)
    .join('\n');

  return `https://wa.me/91${ticket.phone}?text=${encodeURIComponent(text)}`;
}

function matchesField(fieldValue, query) {
  const clean = query.trim().toLowerCase();
  if (!clean) return true;

  const target = (fieldValue || '').toLowerCase();
  if (target.includes(clean)) return true;

  const codeMatch = clean.match(/\(([a-z0-9]{2,5})\)/i);
  if (codeMatch && target.includes(`(${codeMatch[1].toLowerCase()})`)) {
    return true;
  }

  const tokens = clean
    .replace(/[()]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !['jn', 'city', 'cant', 'cantt'].includes(t));

  return tokens.some((token) => target.includes(token));
}

function findStopIndex(stops, query) {
  const clean = query.trim().toLowerCase();
  if (!clean || !Array.isArray(stops) || stops.length === 0) return -1;

  const codeMatch = clean.match(/\(([a-z0-9]{2,5})\)/i);
  const queryCode = codeMatch ? codeMatch[1].toLowerCase() : clean;
  const nameTokens = clean
    .replace(/[()]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !['jn', 'city', 'cant', 'cantt'].includes(t));

  return stops.findIndex((stop) => {
    const sCode = (stop.code || '').toLowerCase();
    const sName = (stop.name || '').toLowerCase();
    if (sCode && (sCode === queryCode || clean === sCode)) return true;
    if (sName && sName.includes(clean)) return true;
    return nameTokens.some((token) => sName.includes(token));
  });
}

function evaluateTicketMatch(ticket, fromQuery, toQuery) {
  const hasFrom = fromQuery.trim() !== '';
  const hasTo = toQuery.trim() !== '';

  if (!hasFrom && !hasTo) {
    return { matched: true, matchType: 'all' };
  }

  const directFrom =
    !hasFrom ||
    matchesField(ticket.from, fromQuery) ||
    matchesField(ticket.boardingPoint, fromQuery);
  const directTo =
    !hasTo ||
    matchesField(ticket.to, toQuery) ||
    matchesField(ticket.droppingPoint, toQuery);

  if (directFrom && directTo) {
    return { matched: true, matchType: 'direct' };
  }

  // Check ordered intermediate stops from RailRadar cache
  const stops = ticket.routeStops;
  if (Array.isArray(stops) && stops.length > 1) {
    const hostFromIdx = findStopIndex(stops, ticket.from);
    const hostToIdx = findStopIndex(stops, ticket.to);
    const minBound = hostFromIdx >= 0 ? hostFromIdx : 0;
    const maxBound = hostToIdx >= 0 ? hostToIdx : stops.length - 1;

    const qFromIdx = hasFrom
      ? directFrom
        ? minBound
        : findStopIndex(stops, fromQuery)
      : minBound;
    const qToIdx = hasTo
      ? directTo
        ? maxBound
        : findStopIndex(stops, toQuery)
      : maxBound;

    const inHostLeg =
      qFromIdx >= minBound &&
      qToIdx <= maxBound &&
      (!hasFrom || !hasTo || qFromIdx < qToIdx);

    if (qFromIdx >= 0 && qToIdx >= 0 && inHostLeg) {
      return { matched: true, matchType: 'via' };
    }
  }

  // Fallback check against host-entered notes / via stops
  const fromOk =
    directFrom || (hasFrom && matchesField(ticket.notes, fromQuery));
  const toOk =
    directTo || (hasTo && matchesField(ticket.notes, toQuery));

  if (fromOk && toOk) {
    return { matched: true, matchType: 'via' };
  }

  return { matched: false, matchType: 'none' };
}

function TicketSeekerScreen({ currentUser, onSignOut, onSwitchPath, onBackHome }) {
  const [activeTab, setActiveTab] = useState('browse');
  const [modeFilter, setModeFilter] = useState('all');
  const [fromQuery, setFromQuery] = useState('');
  const [toQuery, setToQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [fromSuggestions, setFromSuggestions] = useState([]);
  const [toSuggestions, setToSuggestions] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  const todayIso = getTodayIsoDate();
  const modeMeta = MODE_SEARCH_META[modeFilter];

  useEffect(() => {
    let cancelled = false;
    loadActivePublicTickets()
      .then((rows) => {
        if (!cancelled) setTickets(rows);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleStationInput = async (field, value) => {
    if (field === 'from') {
      setFromQuery(value);
    } else {
      setToQuery(value);
    }

    if (modeFilter !== 'train' && modeFilter !== 'flight' && modeFilter !== 'all') {
      setFromSuggestions([]);
      setToSuggestions([]);
      return;
    }

    if (value.trim().length >= 2) {
      let matches = [];
      if (modeFilter === 'flight') {
        matches = searchAirports(value, 6);
      } else if (modeFilter === 'train') {
        matches = await searchStations(value, 6);
      } else {
        const [airports, stations] = await Promise.all([
          Promise.resolve(searchAirports(value, 3)),
          searchStations(value, 4),
        ]);
        matches = [...airports, ...stations];
      }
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
    setFromQuery(toQuery);
    setToQuery(fromQuery);
    setFromSuggestions([]);
    setToSuggestions([]);
  };

  const handleClearFilters = () => {
    setModeFilter('all');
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
  }, [tickets, modeFilter, fromQuery, toQuery, dateFilter]);

  const hasActiveFilters =
    modeFilter !== 'all' ||
    fromQuery.trim() !== '' ||
    toQuery.trim() !== '' ||
    dateFilter !== '';

  return (
    <div className="seeker-screen">
      <AppNavbar
        variant="seeker"
        activeTab={activeTab}
        onTabChange={setActiveTab}
        currentUser={currentUser}
        onSwitchPath={onSwitchPath}
        onSignOut={onSignOut}
        onBackHome={onBackHome}
      />

      <main className="seeker-main">
        {activeTab === 'browse' ? (
          <div className="seeker-browse-wrap">
            <div className="seeker-page-head">
              <h1 className="seeker-title">
                catch an <span className="seeker-title-accent">available seat</span>
              </h1>
              <p className="seeker-subtitle">
                choose your travel mode, enter your route & connect directly on whatsapp.
              </p>
            </div>

            <div className="search-system-wrap">
              <div className="search-mode-dock">
                <div
                  className="search-mode-bar"
                  role="tablist"
                  aria-label="Travel mode filter"
                  style={{
                    '--mode-index': Math.max(
                      0,
                      ['all', 'train', 'bus', 'flight'].indexOf(modeFilter),
                    ),
                  }}
                >
                  {(['all', 'train', 'bus', 'flight']).map((key) => (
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
                      : 'no live tickets posted yet'}
                  </h2>
                  <p className="seeker-empty-text">
                    {hasActiveFilters
                      ? 'try clearing filters or post an urgent request so hosts can reach out.'
                      : 'hosts are adding new train, bus & flight seats — post an urgent request if you need one fast.'}
                  </p>
                  <div className="seeker-empty-actions">
                    {hasActiveFilters ? (
                      <button
                        type="button"
                        className="seeker-outline-btn"
                        onClick={handleClearFilters}
                      >
                        clear filters
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="seeker-solid-btn"
                      onClick={() => setActiveTab('requests')}
                    >
                      post urgent request
                    </button>
                  </div>
                </div>
              ) : (
                <div className="seeker-cards-grid">
                  {filteredTickets.map((ticket) => (
                    <article key={ticket.id} className="seeker-ticket-card">
                      <div className="seeker-ticket-body">
                        <div className="seeker-card-top">
                          <div className="seeker-card-pills">
                            <span className="st-mode-pill">{ticket.mode}</span>
                            {ticket.mode === 'flight' && ticket.flightStops ? (
                              <span className="st-pref-pill">{ticket.flightStops}</span>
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
                            {(ticket.mode === 'train' || ticket.mode === 'flight') &&
                            formatRouteTiming('dep', ticket.departureTime, ticket.date) ? (
                              <span className="st-city-time">
                                {formatRouteTiming(
                                  'dep',
                                  ticket.departureTime,
                                  ticket.date,
                                )}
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
                            {(ticket.mode === 'train' || ticket.mode === 'flight') &&
                            formatRouteTiming(
                              'arr',
                              ticket.arrivalTime,
                              ticket.arrivalDate,
                            ) ? (
                              <span className="st-city-time">
                                {formatRouteTiming(
                                  'arr',
                                  ticket.arrivalTime,
                                  ticket.arrivalDate,
                                )}
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <div className="st-details-grid">
                          <div>
                            <span className="st-label">date</span>
                            <p className="st-val">{formatDisplayDate(ticket.date)}</p>
                          </div>
                          {ticket.mode === 'train' ? (
                            <div>
                              <span className="st-label">ticket status</span>
                              <p className="st-val">{ticket.status}</p>
                            </div>
                          ) : ticket.mode === 'flight' ? (
                            <div>
                              <span className="st-label">baggage</span>
                              <p className="st-val">{ticket.baggage || '15kg + 7kg'}</p>
                            </div>
                          ) : (
                            <div>
                              <span className="st-label">departure time</span>
                              <p className="st-val">{ticket.departureTime || '—'}</p>
                            </div>
                          )}
                          <div>
                            <span className="st-label">class & seat</span>
                            <p className="st-val">{ticket.seatClass}</p>
                          </div>
                          <div>
                            <span className="st-label">fare</span>
                            <p className="st-val st-fare">
                              {ticket.price ? (
                                <>
                                  <span>₹{ticket.price}</span>
                                  <span
                                    className={`st-fare-tag ${
                                      ticket.isNegotiable ? 'is-negotiable' : ''
                                    }`}
                                  >
                                    {ticket.isNegotiable ? 'negotiable' : 'fixed'}
                                  </span>
                                </>
                              ) : (
                                'negotiable'
                              )}
                            </p>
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
                        <span
                          className="st-phone-text"
                          title={`hosted by ${ticket.hostName || 'Verified Traveler'}`}
                        >
                          hosted by {ticket.hostName || 'Verified Traveler'}
                        </span>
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
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : null}

        {activeTab === 'requests' ? (
          <div className="seeker-page-head">
            <h1 className="seeker-title">
              urgent <span className="seeker-title-accent">ticket requests</span>
            </h1>
            <p className="seeker-subtitle">
              post what route & date you urgently need — ready to build next.
            </p>
          </div>
        ) : null}

        {activeTab === 'plan-trip' ? (
          <div className="seeker-page-head">
            <h1 className="seeker-title">
              plan a <span className="seeker-title-accent">trip club</span>
            </h1>
            <p className="seeker-subtitle">
              create holiday squads, split budgets with friends & travel together.
            </p>
          </div>
        ) : null}
      </main>
    </div>
  );
}

export default TicketSeekerScreen;
