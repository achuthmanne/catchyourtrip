import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Ticket,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import { fetchAdminMetrics } from '../data/adminStore';
import { isSwappableRouteMode } from '../utils/routeMatcher';
import { buildShortTicketUrl } from '../utils/ticketSlug';
import NotFoundScreen from './NotFoundScreen';
import SharpArrow from './SharpArrow';
import { TravelModeIllustration } from './TravelModeIcon';
import VerifiedSellerBadge from './VerifiedSellerBadge';
import './AdminDashboardScreen.css';

const MODE_LABELS = [
  { key: 'train', label: 'trains' },
  { key: 'bus', label: 'buses' },
  { key: 'cab', label: 'cabs' },
  { key: 'movie', label: 'movies' },
  { key: 'event', label: 'events' },
  { key: 'hotel', label: 'hotels' },
  { key: 'voucher', label: 'vouchers' },
];

function formatDateTimeIst(isoStr) {
  if (!isoStr) return '—';
  const parsed = new Date(isoStr);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  });
}

function formatDateShortIst(isoStr) {
  if (!isoStr) return '—';
  const parsed = new Date(isoStr);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}

function getInitial(name, email) {
  const src = String(name || email || 'U').trim();
  return src ? src.charAt(0).toUpperCase() : 'U';
}

function GrowthChart({ dailyActivity = [] }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const maxBar = useMemo(() => {
    let peak = 1;
    for (const day of dailyActivity) {
      if (day.users > peak) peak = day.users;
      if (day.tickets > peak) peak = day.tickets;
    }
    return peak;
  }, [dailyActivity]);

  const activeDay =
    hoveredIdx !== null && dailyActivity[hoveredIdx]
      ? dailyActivity[hoveredIdx]
      : dailyActivity[dailyActivity.length - 1] || null;

  return (
    <div className="adm-card">
      <div className="adm-card-head">
        <div>
          <h2 className="adm-card-title">14-day growth</h2>
          <p className="adm-card-sub">
            daily signups &amp; listings created (IST)
          </p>
        </div>

        <div className="adm-chart-legend">
          <span className="adm-legend-item">
            <span className="adm-dot is-users" /> users
          </span>
          <span className="adm-legend-item">
            <span className="adm-dot is-tickets" /> listings
          </span>
        </div>
      </div>

      {activeDay ? (
        <div className="adm-chart-readout">
          <span className="adm-readout-date">{activeDay.label}</span>
          <span className="adm-readout-sep">·</span>
          <span>
            <strong>{activeDay.users}</strong> user
            {activeDay.users === 1 ? '' : 's'}
          </span>
          <span className="adm-readout-sep">·</span>
          <span>
            <strong>{activeDay.tickets}</strong> listing
            {activeDay.tickets === 1 ? '' : 's'}
          </span>
        </div>
      ) : null}

      <div className="adm-bars-grid" role="img" aria-label="14 day activity chart">
        {dailyActivity.map((day, idx) => {
          const userHeight =
            day.users > 0 ? Math.max(10, (day.users / maxBar) * 100) : 4;
          const ticketHeight =
            day.tickets > 0 ? Math.max(10, (day.tickets / maxBar) * 100) : 4;
          const isSelected = hoveredIdx === idx;
          return (
            <button
              key={day.date}
              type="button"
              className={`adm-bar-col ${isSelected ? 'is-selected' : ''}`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onFocus={() => setHoveredIdx(idx)}
              onClick={() => setHoveredIdx(idx)}
            >
              <div className="adm-bar-pair">
                <span
                  className={`adm-bar is-users ${day.users === 0 ? 'is-zero' : ''}`}
                  style={{ height: `${userHeight}%` }}
                />
                <span
                  className={`adm-bar is-tickets ${
                    day.tickets === 0 ? 'is-zero' : ''
                  }`}
                  style={{ height: `${ticketHeight}%` }}
                />
              </div>
              <span className="adm-bar-day">
                {idx === 0 || idx === 6 || idx === dailyActivity.length - 1
                  ? day.label
                  : ''}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function AdminDashboardScreen({ currentUser, onSignOut, onBackHome }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(false);
  const [denied, setDenied] = useState(false);
  const [metrics, setMetrics] = useState(null);
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState('all');
  const [listingSearch, setListingSearch] = useState('');
  const [listingModeFilter, setListingModeFilter] = useState('all');

  const isClientAdmin = currentUser?.role === 'admin';

  const loadDashboard = useCallback(async () => {
    if (!currentUser?.id || !isClientAdmin) {
      setDenied(true);
      return;
    }
    setLoading(true);
    const res = await fetchAdminMetrics();
    if (!res.ok) {
      setMetrics(null);
      setDenied(true);
    } else {
      setMetrics(res.data);
      setDenied(false);
    }
    setLoading(false);
  }, [currentUser?.id, isClientAdmin]);

  useEffect(() => {
    if (!currentUser?.id || !isClientAdmin) {
      return undefined;
    }

    let cancelled = false;
    fetchAdminMetrics().then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setMetrics(null);
        setDenied(true);
      } else {
        setMetrics(res.data);
        setDenied(false);
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [currentUser?.id, isClientAdmin]);

  useEffect(() => {
    if (metrics?.ok) {
      document.title = 'overview · catch your ticket';
    }
  }, [metrics]);

  const allUsers = useMemo(
    () => (Array.isArray(metrics?.users) ? metrics.users : []),
    [metrics],
  );

  const recentListings = useMemo(
    () =>
      Array.isArray(metrics?.recentListings) ? metrics.recentListings : [],
    [metrics],
  );

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return allUsers.filter((user) => {
      if (userFilter === 'verified' && !user.whatsappVerified) return false;
      if (userFilter === 'sellers' && !(user.ticketsCount > 0)) return false;
      if (userFilter === 'admins' && user.role !== 'admin') return false;
      if (!q) return true;
      return (
        String(user.name || '').toLowerCase().includes(q) ||
        String(user.email || '').toLowerCase().includes(q) ||
        String(user.phone || '').toLowerCase().includes(q)
      );
    });
  }, [allUsers, userSearch, userFilter]);

  const filteredListings = useMemo(() => {
    const q = listingSearch.trim().toLowerCase();
    return recentListings.filter((item) => {
      if (listingModeFilter !== 'all' && item.mode !== listingModeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        String(item.serviceName || '').toLowerCase().includes(q) ||
        String(item.from || '').toLowerCase().includes(q) ||
        String(item.to || '').toLowerCase().includes(q) ||
        String(item.hostName || '').toLowerCase().includes(q)
      );
    });
  }, [recentListings, listingSearch, listingModeFilter]);

  if (!isClientAdmin || denied) {
    return <NotFoundScreen onBackHome={onBackHome} />;
  }

  const counts = metrics?.counts || null;
  if (!counts) {
    return <div style={{ minHeight: '100vh', background: '#ffffff' }} />;
  }

  const totalBase = Math.max(1, counts.totalUsers);
  const verifiedPct = Math.round(
    (counts.verifiedSellersCount / totalBase) * 100,
  );
  const sellersPct = Math.round(
    ((counts.activeSellersCount || 0) / totalBase) * 100,
  );
  const termsPct = Math.round((counts.termsAcceptedCount / totalBase) * 100);

  const funnelSteps = [
    { label: 'signed up', count: counts.totalUsers, pct: 100 },
    { label: 'accepted terms', count: counts.termsAcceptedCount, pct: termsPct },
    {
      label: 'verified whatsapp',
      count: counts.verifiedSellersCount,
      pct: verifiedPct,
    },
    {
      label: 'posted a listing',
      count: counts.activeSellersCount || 0,
      pct: sellersPct,
    },
  ];

  const navTabs = [
    { id: 'overview', label: 'overview' },
    { id: 'users', label: 'users', count: counts.totalUsers },
    { id: 'listings', label: 'listings', count: counts.ticketsActive },
  ];

  return (
    <div className="adm-screen">
      <header className="adm-navbar">
        <div className="adm-navbar-inner">
          <div className="adm-nav-left">
            <button
              type="button"
              className="adm-brand-btn"
              onClick={onBackHome}
              aria-label="Back to splash screen"
            >
              <span className="adm-brand-text">
                catch{' '}
                <span className="adm-brand-accent">
                  your
                  <svg
                    className="adm-brand-arc"
                    viewBox="0 0 120 14"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M2 10 Q58 2 118 7"
                      stroke="#ef233c"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>{' '}
                ticket
              </span>
            </button>
          </div>

          <nav className="adm-nav-center" aria-label="Console navigation">
            <div className="adm-tabs-pill" role="tablist">
              {navTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  className={`adm-nav-tab ${
                    activeTab === tab.id ? 'is-active' : ''
                  }`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' ? (
                    <span className="adm-nav-count">{tab.count}</span>
                  ) : null}
                </button>
              ))}
            </div>
          </nav>

          <div className="adm-nav-right">
            <button
              type="button"
              className="adm-ghost-btn"
              onClick={loadDashboard}
              disabled={loading}
              aria-label="Refresh dashboard data"
            >
              <RefreshCw
                size={14}
                strokeWidth={2.2}
                className={loading ? 'adm-spin' : ''}
              />
              <span>{loading ? 'syncing' : 'refresh'}</span>
            </button>

            <div className="adm-owner-pill" title={metrics.admin?.email}>
              <span className="adm-owner-avatar" aria-hidden="true">
                {getInitial(metrics.admin?.name, metrics.admin?.email)}
              </span>
              <span className="adm-owner-name">
                {metrics.admin?.name || 'Owner'}
              </span>
            </div>

            <button
              type="button"
              className="adm-ghost-btn"
              onClick={onBackHome}
            >
              public site
            </button>

            <button
              type="button"
              className="adm-ghost-btn is-signout"
              onClick={async () => {
                await onSignOut?.();
                onBackHome?.();
              }}
              aria-label="Sign out"
            >
              <LogOut size={14} strokeWidth={2.1} />
            </button>
          </div>
        </div>
      </header>

      <main className="adm-main">
        <div className="adm-hero">
          <div className="adm-hero-copy">
            <div className="adm-hero-eyebrow">
              <span className="adm-live-dot" aria-hidden="true" />
              <span>live · catchyourticket.in · updated {formatDateTimeIst(metrics.generatedAt)}</span>
            </div>
            <h1 className="adm-hero-title">
              {activeTab === 'overview' ? (
                <>
                  platform <span className="adm-hero-accent">overview</span>
                </>
              ) : activeTab === 'users' ? (
                <>
                  registered <span className="adm-hero-accent">users</span>
                </>
              ) : (
                <>
                  live <span className="adm-hero-accent">listings</span>
                </>
              )}
            </h1>
          </div>

          <div className="adm-hero-pills">
            <span className="adm-status-chip">
              <ShieldCheck size={14} strokeWidth={2.2} />
              <span>owner verified</span>
            </span>
          </div>
        </div>

        {activeTab === 'overview' ? (
          <div className="adm-stack">
            <section className="adm-kpi-grid" aria-label="Key Metrics">
              <article className="adm-kpi-card is-primary">
                <div className="adm-kpi-head">
                  <span className="adm-kpi-label">total users</span>
                  <span className="adm-kpi-icon is-crimson">
                    <Users size={16} strokeWidth={2.1} />
                  </span>
                </div>
                <div className="adm-kpi-num-row">
                  <strong className="adm-kpi-num">{counts.totalUsers}</strong>
                  {counts.newUsersLast7Days > 0 ? (
                    <span className="adm-delta is-green">
                      +{counts.newUsersLast7Days} · 7d
                    </span>
                  ) : null}
                </div>
                <p className="adm-kpi-meta">
                  {counts.newUsersToday} joined today · {counts.authUsersCount}{' '}
                  auth accounts
                </p>
              </article>

              <article className="adm-kpi-card">
                <div className="adm-kpi-head">
                  <span className="adm-kpi-label">verified sellers</span>
                  <span className="adm-kpi-icon is-green">
                    <ShieldCheck size={16} strokeWidth={2.1} />
                  </span>
                </div>
                <div className="adm-kpi-num-row">
                  <strong className="adm-kpi-num">
                    {counts.verifiedSellersCount}
                  </strong>
                  <span className="adm-delta">{verifiedPct}% rate</span>
                </div>
                <p className="adm-kpi-meta">
                  whatsapp verified out of {counts.totalUsers} users
                </p>
              </article>

              <article className="adm-kpi-card">
                <div className="adm-kpi-head">
                  <span className="adm-kpi-label">active sellers</span>
                  <span className="adm-kpi-icon">
                    <TrendingUp size={16} strokeWidth={2.1} />
                  </span>
                </div>
                <div className="adm-kpi-num-row">
                  <strong className="adm-kpi-num">
                    {counts.activeSellersCount || 0}
                  </strong>
                  <span className="adm-delta">{sellersPct}% hosted</span>
                </div>
                <p className="adm-kpi-meta">
                  users who posted at least 1 listing
                </p>
              </article>

              <article className="adm-kpi-card">
                <div className="adm-kpi-head">
                  <span className="adm-kpi-label">live listings</span>
                  <span className="adm-kpi-icon is-crimson">
                    <Zap size={16} strokeWidth={2.1} />
                  </span>
                </div>
                <div className="adm-kpi-num-row">
                  <strong className="adm-kpi-num">
                    {counts.ticketsActive}
                  </strong>
                  <span className="adm-delta">{counts.ticketsSold} sold</span>
                </div>
                <p className="adm-kpi-meta">
                  {counts.urgentRequestsActive} active urgent requests
                </p>
              </article>
            </section>

            <section className="adm-analytics-split">
              <GrowthChart dailyActivity={metrics.dailyActivity || []} />

              <div className="adm-card">
                <div className="adm-card-head">
                  <div>
                    <h2 className="adm-card-title">user funnel</h2>
                    <p className="adm-card-sub">
                      conversion from signup to active seller
                    </p>
                  </div>
                </div>

                <div className="adm-funnel-list">
                  {funnelSteps.map((step, i) => (
                    <div key={step.label} className="adm-funnel-item">
                      <div className="adm-funnel-labels">
                        <span>{step.label}</span>
                        <strong>
                          {step.count}{' '}
                          <span className="adm-pct">({step.pct}%)</span>
                        </strong>
                      </div>
                      <div className="adm-track">
                        <div
                          className={`adm-fill ${i === 3 ? 'is-crimson' : ''}`}
                          style={{ width: `${Math.min(100, step.pct)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="adm-cat-block">
                  <span className="adm-cat-title">active by category</span>
                  <div className="adm-cat-chips">
                    {MODE_LABELS.map(({ key, label }) => {
                      const n = counts.byMode?.[key] ?? 0;
                      return (
                        <button
                          key={key}
                          type="button"
                          className={`adm-cat-chip ${n > 0 ? 'has-val' : ''}`}
                          onClick={() => {
                            setListingModeFilter(key);
                            setActiveTab('listings');
                          }}
                        >
                          <TravelModeIllustration
                            mode={key}
                            active={n > 0}
                            className="adm-cat-svg"
                          />
                          <span>{label}</span>
                          <strong>{n}</strong>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            <section className="adm-card is-table-card">
              <div className="adm-surface-head">
                <div>
                  <h2 className="adm-card-title">latest signups</h2>
                  <p className="adm-card-sub">
                    most recent accounts registered on catch your ticket
                  </p>
                </div>
                <button
                  type="button"
                  className="adm-view-all-btn"
                  onClick={() => setActiveTab('users')}
                >
                  <span>view all {allUsers.length} users</span>
                  <SharpArrow className="adm-arrow-sm" />
                </button>
              </div>

              <div className="adm-table-scroll">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>user</th>
                      <th>whatsapp</th>
                      <th>listings</th>
                      <th>joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allUsers.slice(0, 6).map((user) => (
                      <tr key={user.id}>
                        <td>
                          <div className="adm-u-cell">
                            <span className="adm-u-avatar">
                              {getInitial(user.name, user.email)}
                            </span>
                            <div className="adm-u-text">
                              <strong>
                                {user.name}
                                {user.role === 'admin' ? (
                                  <span className="adm-owner-tag">owner</span>
                                ) : null}
                              </strong>
                              <span>{user.email}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="adm-wa-wrap">
                            {user.whatsappVerified ? (
                              <VerifiedSellerBadge variant="stamp" />
                            ) : (
                              <span className="adm-muted-val">
                                {user.phone ? 'unverified' : 'not linked'}
                              </span>
                            )}
                            {user.phone ? (
                              <span className="adm-phone-num">
                                +91 {user.phone}
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td>
                          <span className="adm-count-val">
                            {user.ticketsCount || 0}
                          </span>
                        </td>
                        <td className="adm-date-td">
                          {formatDateShortIst(user.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        ) : activeTab === 'users' ? (
          <section className="adm-card is-table-card">
            <div className="adm-surface-head is-toolbar">
              <div className="adm-filter-pills">
                {[
                  { id: 'all', label: `all (${allUsers.length})` },
                  {
                    id: 'verified',
                    label: `verified (${counts.verifiedSellersCount})`,
                  },
                  {
                    id: 'sellers',
                    label: `sellers (${counts.activeSellersCount || 0})`,
                  },
                  {
                    id: 'admins',
                    label: `owner (${counts.adminsCount})`,
                  },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className={`adm-seg-pill ${
                      userFilter === tab.id ? 'is-active' : ''
                    }`}
                    onClick={() => setUserFilter(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <label className="adm-search-pill">
                <Search size={14} strokeWidth={2.1} />
                <input
                  type="search"
                  placeholder="search name, email, or phone..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
              </label>
            </div>

            {filteredUsers.length === 0 ? (
              <p className="adm-empty-state">no matching users found.</p>
            ) : (
              <div className="adm-table-scroll">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>user</th>
                      <th>whatsapp</th>
                      <th>listings</th>
                      <th>provider</th>
                      <th>joined (IST)</th>
                      <th>last active</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((user) => (
                      <tr key={user.id}>
                        <td>
                          <div className="adm-u-cell">
                            <span className="adm-u-avatar">
                              {getInitial(user.name, user.email)}
                            </span>
                            <div className="adm-u-text">
                              <strong>
                                {user.name}
                                {user.role === 'admin' ? (
                                  <span className="adm-owner-tag">owner</span>
                                ) : null}
                              </strong>
                              <span>{user.email}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="adm-wa-wrap">
                            {user.whatsappVerified ? (
                              <VerifiedSellerBadge variant="stamp" />
                            ) : (
                              <span className="adm-muted-val">
                                {user.phone ? 'unverified' : 'not linked'}
                              </span>
                            )}
                            {user.phone ? (
                              <span className="adm-phone-num">
                                +91 {user.phone}
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td>
                          <span className="adm-count-val">
                            {user.ticketsCount || 0}
                          </span>
                        </td>
                        <td>
                          <span className="adm-provider-pill">
                            {user.provider}
                          </span>
                        </td>
                        <td className="adm-date-td">
                          {formatDateTimeIst(user.createdAt)}
                        </td>
                        <td className="adm-date-td">
                          {formatDateTimeIst(user.lastSignInAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : (
          <section className="adm-card is-table-card">
            <div className="adm-surface-head is-toolbar">
              <div className="adm-filter-pills">
                <button
                  type="button"
                  className={`adm-seg-pill ${
                    listingModeFilter === 'all' ? 'is-active' : ''
                  }`}
                  onClick={() => setListingModeFilter('all')}
                >
                  all ({recentListings.length})
                </button>
                {MODE_LABELS.map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    className={`adm-seg-pill ${
                      listingModeFilter === key ? 'is-active' : ''
                    }`}
                    onClick={() => setListingModeFilter(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <label className="adm-search-pill">
                <Search size={14} strokeWidth={2.1} />
                <input
                  type="search"
                  placeholder="search title, route, seller..."
                  value={listingSearch}
                  onChange={(e) => setListingSearch(e.target.value)}
                />
              </label>
            </div>

            {filteredListings.length === 0 ? (
              <p className="adm-empty-state">no matching listings found.</p>
            ) : (
              <div className="adm-table-scroll">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>listing</th>
                      <th>route / venue</th>
                      <th>seller</th>
                      <th>price</th>
                      <th>status</th>
                      <th>posted</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {filteredListings.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="adm-listing-cell">
                            <TravelModeIllustration
                              mode={item.mode}
                              active
                              className="adm-cat-svg"
                            />
                            <div className="adm-listing-copy">
                              <span className="adm-mode-tag">{item.mode}</span>
                              <strong>{item.serviceName}</strong>
                            </div>
                          </div>
                        </td>
                        <td className="adm-route-td">
                          {isSwappableRouteMode(item.mode)
                            ? `${item.from} → ${item.to}`
                            : `${item.from} · ${item.to}`}
                        </td>
                        <td>
                          <div className="adm-wa-wrap">
                            <span>{item.hostName}</span>
                            {item.whatsappVerified ? (
                              <VerifiedSellerBadge variant="stamp" />
                            ) : null}
                          </div>
                        </td>
                        <td className="adm-price-td">
                          {item.price ? `₹${item.price}` : '—'}
                        </td>
                        <td>
                          <span
                            className={`adm-avail-pill ${
                              item.availability === 'sold'
                                ? 'is-sold'
                                : item.availability === 'on hold'
                                  ? 'is-hold'
                                  : 'is-avail'
                            }`}
                          >
                            {item.availability}
                          </span>
                        </td>
                        <td className="adm-date-td">
                          {formatDateShortIst(item.createdAt)}
                        </td>
                        <td>
                          <a
                            href={buildShortTicketUrl(item)}
                            target="_blank"
                            rel="noreferrer"
                            className="adm-ext-link"
                            aria-label="Open listing"
                          >
                            <Ticket size={14} strokeWidth={2.1} />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default AdminDashboardScreen;
