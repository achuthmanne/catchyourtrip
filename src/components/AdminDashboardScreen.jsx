import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  LayoutDashboard,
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
import './AdminDashboardScreen.css';

const MODE_LABELS = [
  { key: 'train', label: 'Trains' },
  { key: 'bus', label: 'Buses' },
  { key: 'cab', label: 'Cabs' },
  { key: 'movie', label: 'Movies' },
  { key: 'event', label: 'Events' },
  { key: 'hotel', label: 'Hotels' },
  { key: 'voucher', label: 'Vouchers' },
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
  const src = String(name || email || 'A').trim();
  return src ? src.charAt(0).toUpperCase() : 'A';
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
    <div className="adm-chart-card">
      <div className="adm-card-head">
        <div>
          <h2 className="adm-card-title">14-Day Growth</h2>
          <p className="adm-card-sub">
            Daily signups &amp; listings created (IST)
          </p>
        </div>

        <div className="adm-chart-legend">
          <span className="adm-legend-item">
            <span className="adm-dot is-users" /> Users
          </span>
          <span className="adm-legend-item">
            <span className="adm-dot is-tickets" /> Listings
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
          const userHeight = day.users > 0 ? Math.max(8, (day.users / maxBar) * 100) : 3;
          const ticketHeight =
            day.tickets > 0 ? Math.max(8, (day.tickets / maxBar) * 100) : 3;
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
      document.title = 'Founder Console · catch your ticket';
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
    return <div style={{ minHeight: '100vh', background: '#f8fafc' }} />;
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
    { label: 'Signed up', count: counts.totalUsers, pct: 100 },
    { label: 'Accepted Terms', count: counts.termsAcceptedCount, pct: termsPct },
    {
      label: 'Verified WhatsApp',
      count: counts.verifiedSellersCount,
      pct: verifiedPct,
    },
    {
      label: 'Posted a Listing',
      count: counts.activeSellersCount || 0,
      pct: sellersPct,
    },
  ];

  return (
    <div className="adm-shell">
      <aside className="adm-sidebar">
        <div className="adm-side-top">
          <button
            type="button"
            className="adm-side-brand"
            onClick={onBackHome}
          >
            <span className="adm-wordmark">
              catch <span className="adm-wordmark-red">your</span> ticket
            </span>
          </button>
          <span className="adm-env-pill">
            <span className="adm-live-dot" />
            <span>Production Console</span>
          </span>
        </div>

        <nav className="adm-side-nav" aria-label="Dashboard sections">
          <button
            type="button"
            className={`adm-nav-item ${
              activeTab === 'overview' ? 'is-active' : ''
            }`}
            onClick={() => setActiveTab('overview')}
          >
            <LayoutDashboard size={17} strokeWidth={2} />
            <span>Overview</span>
          </button>

          <button
            type="button"
            className={`adm-nav-item ${activeTab === 'users' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <Users size={17} strokeWidth={2} />
            <span>Users</span>
            <span className="adm-nav-badge">{counts.totalUsers}</span>
          </button>

          <button
            type="button"
            className={`adm-nav-item ${
              activeTab === 'listings' ? 'is-active' : ''
            }`}
            onClick={() => setActiveTab('listings')}
          >
            <Ticket size={17} strokeWidth={2} />
            <span>Listings</span>
            <span className="adm-nav-badge">{counts.ticketsActive}</span>
          </button>
        </nav>

        <div className="adm-side-footer">
          <div className="adm-owner-card">
            <span className="adm-owner-avatar">
              {getInitial(metrics.admin?.name, metrics.admin?.email)}
            </span>
            <div className="adm-owner-meta">
              <strong>{metrics.admin?.name || 'Owner'}</strong>
              <span>{metrics.admin?.email}</span>
            </div>
          </div>

          <div className="adm-side-links">
            <button
              type="button"
              className="adm-side-link"
              onClick={onBackHome}
            >
              <SharpArrow direction="left" className="adm-arrow-sm" />
              <span>Public site</span>
            </button>
            <button
              type="button"
              className="adm-side-link is-danger"
              onClick={async () => {
                await onSignOut?.();
                onBackHome?.();
              }}
            >
              <LogOut size={14} strokeWidth={2} />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </aside>

      <div className="adm-workspace">
        <header className="adm-mobile-top">
          <div className="adm-mobile-bar">
            <span className="adm-wordmark">
              catch <span className="adm-wordmark-red">your</span> ticket
            </span>
            <div className="adm-mobile-actions">
              <button
                type="button"
                className="adm-icon-btn"
                onClick={loadDashboard}
                disabled={loading}
                aria-label="Refresh metrics"
              >
                <RefreshCw
                  size={15}
                  className={loading ? 'adm-spin' : ''}
                />
              </button>
              <button
                type="button"
                className="adm-pill-btn"
                onClick={onBackHome}
              >
                Site
              </button>
            </div>
          </div>

          <div className="adm-mobile-tabs">
            <button
              type="button"
              className={`adm-m-tab ${
                activeTab === 'overview' ? 'is-active' : ''
              }`}
              onClick={() => setActiveTab('overview')}
            >
              Overview
            </button>
            <button
              type="button"
              className={`adm-m-tab ${activeTab === 'users' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('users')}
            >
              Users ({counts.totalUsers})
            </button>
            <button
              type="button"
              className={`adm-m-tab ${
                activeTab === 'listings' ? 'is-active' : ''
              }`}
              onClick={() => setActiveTab('listings')}
            >
              Listings ({counts.ticketsActive})
            </button>
          </div>
        </header>

        <main className="adm-content">
          <div className="adm-page-head">
            <div>
              <h1 className="adm-page-title">
                {activeTab === 'overview'
                  ? 'Executive Overview'
                  : activeTab === 'users'
                    ? 'Users Directory'
                    : 'Listings Inventory'}
              </h1>
              <p className="adm-page-sub">
                catchyourticket.in · synced {formatDateTimeIst(metrics.generatedAt)}{' '}
                IST
              </p>
            </div>

            <button
              type="button"
              className="adm-refresh-btn"
              onClick={loadDashboard}
              disabled={loading}
            >
              <RefreshCw
                size={14}
                strokeWidth={2.2}
                className={loading ? 'adm-spin' : ''}
              />
              <span>{loading ? 'Syncing...' : 'Refresh data'}</span>
            </button>
          </div>

          {activeTab === 'overview' ? (
            <>
              <section className="adm-kpi-row" aria-label="Key Metrics">
                <article className="adm-kpi">
                  <div className="adm-kpi-top">
                    <span className="adm-kpi-name">Total Users</span>
                    <span className="adm-kpi-icon-box">
                      <Users size={16} strokeWidth={2} />
                    </span>
                  </div>
                  <div className="adm-kpi-num-row">
                    <strong className="adm-kpi-num">{counts.totalUsers}</strong>
                    {counts.newUsersLast7Days > 0 ? (
                      <span className="adm-delta is-positive">
                        +{counts.newUsersLast7Days} · 7d
                      </span>
                    ) : null}
                  </div>
                  <p className="adm-kpi-foot">
                    {counts.newUsersToday} joined today ·{' '}
                    {counts.authUsersCount} auth accounts
                  </p>
                </article>

                <article className="adm-kpi">
                  <div className="adm-kpi-top">
                    <span className="adm-kpi-name">Verified Sellers</span>
                    <span className="adm-kpi-icon-box is-green">
                      <ShieldCheck size={16} strokeWidth={2} />
                    </span>
                  </div>
                  <div className="adm-kpi-num-row">
                    <strong className="adm-kpi-num">
                      {counts.verifiedSellersCount}
                    </strong>
                    <span className="adm-delta">{verifiedPct}% rate</span>
                  </div>
                  <p className="adm-kpi-foot">
                    WhatsApp confirmed out of {counts.totalUsers} users
                  </p>
                </article>

                <article className="adm-kpi">
                  <div className="adm-kpi-top">
                    <span className="adm-kpi-name">Active Sellers</span>
                    <span className="adm-kpi-icon-box">
                      <TrendingUp size={16} strokeWidth={2} />
                    </span>
                  </div>
                  <div className="adm-kpi-num-row">
                    <strong className="adm-kpi-num">
                      {counts.activeSellersCount || 0}
                    </strong>
                    <span className="adm-delta">{sellersPct}% hosted</span>
                  </div>
                  <p className="adm-kpi-foot">
                    Users who posted at least 1 listing
                  </p>
                </article>

                <article className="adm-kpi">
                  <div className="adm-kpi-top">
                    <span className="adm-kpi-name">Live Listings</span>
                    <span className="adm-kpi-icon-box is-red">
                      <Zap size={16} strokeWidth={2} />
                    </span>
                  </div>
                  <div className="adm-kpi-num-row">
                    <strong className="adm-kpi-num">
                      {counts.ticketsActive}
                    </strong>
                    <span className="adm-delta">
                      {counts.ticketsSold} sold
                    </span>
                  </div>
                  <p className="adm-kpi-foot">
                    {counts.urgentRequestsActive} active urgent requests
                  </p>
                </article>
              </section>

              <section className="adm-analytics-split">
                <GrowthChart dailyActivity={metrics.dailyActivity || []} />

                <div className="adm-funnel-card">
                  <div className="adm-card-head">
                    <div>
                      <h2 className="adm-card-title">User Funnel</h2>
                      <p className="adm-card-sub">
                        Activation from signup to listing
                      </p>
                    </div>
                  </div>

                  <div className="adm-funnel-list">
                    {funnelSteps.map((step) => (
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
                            className="adm-fill"
                            style={{ width: `${Math.min(100, step.pct)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="adm-cat-mini">
                    <span className="adm-cat-mini-title">
                      Active by category
                    </span>
                    <div className="adm-cat-chips">
                      {MODE_LABELS.map(({ key, label }) => {
                        const n = counts.byMode?.[key] ?? 0;
                        return (
                          <span
                            key={key}
                            className={`adm-cat-chip ${n > 0 ? 'has-val' : ''}`}
                          >
                            {label} <strong>{n}</strong>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </section>

              <section className="adm-surface-card">
                <div className="adm-surface-head">
                  <div>
                    <h2 className="adm-card-title">Latest Signups</h2>
                    <p className="adm-card-sub">
                      Most recent users who joined catch your ticket
                    </p>
                  </div>
                  <button
                    type="button"
                    className="adm-text-btn"
                    onClick={() => setActiveTab('users')}
                  >
                    <span>View all {allUsers.length} users</span>
                    <SharpArrow className="adm-arrow-sm" />
                  </button>
                </div>

                <div className="adm-table-scroll">
                  <table className="adm-table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>WhatsApp</th>
                        <th>Listings</th>
                        <th>Joined</th>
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
                                    <span className="adm-role-tag">owner</span>
                                  ) : null}
                                </strong>
                                <span>{user.email}</span>
                              </div>
                            </div>
                          </td>
                          <td>
                            {user.whatsappVerified ? (
                              <span className="adm-status-pill is-verified">
                                <CheckCircle2 size={12} strokeWidth={2.3} />
                                <span>
                                  {user.phone ? `+91 ${user.phone}` : 'Verified'}
                                </span>
                              </span>
                            ) : user.phone ? (
                              <span className="adm-muted-val">
                                +91 {user.phone}
                              </span>
                            ) : (
                              <span className="adm-muted-val">Not linked</span>
                            )}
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
            </>
          ) : activeTab === 'users' ? (
            <section className="adm-surface-card">
              <div className="adm-surface-head is-toolbar">
                <div className="adm-filter-group">
                  {[
                    { id: 'all', label: `All (${allUsers.length})` },
                    {
                      id: 'verified',
                      label: `Verified (${counts.verifiedSellersCount})`,
                    },
                    {
                      id: 'sellers',
                      label: `Sellers (${counts.activeSellersCount || 0})`,
                    },
                    {
                      id: 'admins',
                      label: `Owner (${counts.adminsCount})`,
                    },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      className={`adm-seg-btn ${
                        userFilter === tab.id ? 'is-active' : ''
                      }`}
                      onClick={() => setUserFilter(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <label className="adm-search-field">
                  <Search size={14} strokeWidth={2} />
                  <input
                    type="search"
                    placeholder="Search name, email, or phone..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                  />
                </label>
              </div>

              {filteredUsers.length === 0 ? (
                <p className="adm-empty-state">No matching users found.</p>
              ) : (
                <div className="adm-table-scroll">
                  <table className="adm-table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>WhatsApp</th>
                        <th>Listings</th>
                        <th>Provider</th>
                        <th>Joined (IST)</th>
                        <th>Last Active</th>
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
                                    <span className="adm-role-tag">owner</span>
                                  ) : null}
                                </strong>
                                <span>{user.email}</span>
                              </div>
                            </div>
                          </td>
                          <td>
                            {user.whatsappVerified ? (
                              <span className="adm-status-pill is-verified">
                                <CheckCircle2 size={12} strokeWidth={2.3} />
                                <span>
                                  {user.phone ? `+91 ${user.phone}` : 'Verified'}
                                </span>
                              </span>
                            ) : user.phone ? (
                              <span className="adm-muted-val">
                                +91 {user.phone}
                              </span>
                            ) : (
                              <span className="adm-muted-val">Not linked</span>
                            )}
                          </td>
                          <td>
                            <span className="adm-count-val">
                              {user.ticketsCount || 0}
                            </span>
                          </td>
                          <td>
                            <span className="adm-provider-tag">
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
            <section className="adm-surface-card">
              <div className="adm-surface-head is-toolbar">
                <div className="adm-filter-group">
                  <button
                    type="button"
                    className={`adm-seg-btn ${
                      listingModeFilter === 'all' ? 'is-active' : ''
                    }`}
                    onClick={() => setListingModeFilter('all')}
                  >
                    All ({recentListings.length})
                  </button>
                  {MODE_LABELS.map(({ key, label }) => (
                    <button
                      key={key}
                      type="button"
                      className={`adm-seg-btn ${
                        listingModeFilter === key ? 'is-active' : ''
                      }`}
                      onClick={() => setListingModeFilter(key)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <label className="adm-search-field">
                  <Search size={14} strokeWidth={2} />
                  <input
                    type="search"
                    placeholder="Search title, route, seller..."
                    value={listingSearch}
                    onChange={(e) => setListingSearch(e.target.value)}
                  />
                </label>
              </div>

              {filteredListings.length === 0 ? (
                <p className="adm-empty-state">No matching listings found.</p>
              ) : (
                <div className="adm-table-scroll">
                  <table className="adm-table">
                    <thead>
                      <tr>
                        <th>Listing</th>
                        <th>Route / Venue</th>
                        <th>Seller</th>
                        <th>Price</th>
                        <th>Status</th>
                        <th>Posted</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {filteredListings.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <div className="adm-listing-cell">
                              <span className="adm-mode-tag">{item.mode}</span>
                              <strong>{item.serviceName}</strong>
                            </div>
                          </td>
                          <td className="adm-route-td">
                            {isSwappableRouteMode(item.mode)
                              ? `${item.from} → ${item.to}`
                              : `${item.from} · ${item.to}`}
                          </td>
                          <td>{item.hostName}</td>
                          <td className="adm-price-td">
                            {item.price ? `₹${item.price}` : '—'}
                          </td>
                          <td>
                            <span
                              className={`adm-status-pill ${
                                item.availability === 'sold'
                                  ? 'is-sold'
                                  : item.availability === 'on hold'
                                    ? 'is-hold'
                                    : 'is-verified'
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
                              <ExternalLink size={14} />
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
    </div>
  );
}

export default AdminDashboardScreen;
