import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Ticket,
  Users,
  Zap,
} from 'lucide-react';
import { fetchAdminMetrics } from '../data/adminStore';
import NotFoundScreen from './NotFoundScreen';
import SharpArrow from './SharpArrow';
import VerifiedSellerBadge from './VerifiedSellerBadge';
import './AdminDashboardScreen.css';

const MODE_ORDER = ['train', 'bus', 'cab', 'movie', 'event', 'hotel', 'voucher'];

function formatAdminDate(isoStr) {
  if (!isoStr) return '—';
  const parsed = new Date(isoStr);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  });
}

function AdminDashboardScreen({ currentUser, onSignOut, onBackHome }) {
  const [loading, setLoading] = useState(false);
  const [denied, setDenied] = useState(false);
  const [metrics, setMetrics] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [userFilter, setUserFilter] = useState('all');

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
      document.title = 'Admin Overview · catch your ticket';
    }
  }, [metrics]);

  const allUsers = useMemo(
    () => (Array.isArray(metrics?.users) ? metrics.users : []),
    [metrics],
  );

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allUsers.filter((user) => {
      if (userFilter === 'verified' && !user.whatsappVerified) return false;
      if (userFilter === 'admins' && user.role !== 'admin') return false;
      if (!q) return true;
      return (
        String(user.name || '').toLowerCase().includes(q) ||
        String(user.email || '').toLowerCase().includes(q) ||
        String(user.phone || '').toLowerCase().includes(q) ||
        String(user.role || '').toLowerCase().includes(q)
      );
    });
  }, [allUsers, searchQuery, userFilter]);

  if (!isClientAdmin || denied) {
    return <NotFoundScreen onBackHome={onBackHome} />;
  }

  const counts = metrics?.counts || null;
  if (!counts) {
    return <div style={{ minHeight: '100vh', background: '#ffffff' }} />;
  }

  return (
    <div className="adm-screen">
      <header className="adm-header">
        <div className="adm-header-inner">
          <div className="adm-brand-group">
            <button
              type="button"
              className="adm-brand-btn"
              onClick={onBackHome}
              aria-label="Back to catch your ticket home"
            >
              <span className="adm-brand-text">
                catch <span className="adm-brand-accent">your</span> ticket
              </span>
            </button>
            <span className="adm-rbac-pill">
              <ShieldCheck size={12} strokeWidth={2.4} />
              <span>RBAC · Admin</span>
            </span>
          </div>

          <div className="adm-header-actions">
            <span className="adm-user-email" title={currentUser.email}>
              {currentUser.email || currentUser.name}
            </span>
            <button
              type="button"
              className="adm-btn"
              onClick={loadDashboard}
              disabled={loading}
            >
              <RefreshCw
                size={14}
                strokeWidth={2.2}
                className={loading ? 'adm-spin' : ''}
              />
              <span>refresh</span>
            </button>
            <button
              type="button"
              className="adm-btn"
              onClick={async () => {
                await onSignOut?.();
                onBackHome?.();
              }}
            >
              <LogOut size={14} strokeWidth={2.1} />
              <span>sign out</span>
            </button>
            <button type="button" className="adm-btn" onClick={onBackHome}>
              <SharpArrow direction="left" className="adm-back-arrow" />
              <span>home</span>
            </button>
          </div>
        </div>
      </header>

      <main className="adm-main">
        <div className="adm-dashboard">
          <section className="adm-hero">
            <div>
              <h1 className="adm-hero-title">
                platform <span className="adm-accent">overview</span>
              </h1>
              <p className="adm-hero-sub">
                live RBAC-protected metrics · last updated{' '}
                {formatAdminDate(metrics.generatedAt)}
              </p>
            </div>
            <span className="adm-verified-admin-tag">
              <ShieldCheck size={14} strokeWidth={2.3} />
              <span>owner verified ({metrics.admin?.email})</span>
            </span>
          </section>

          <section className="adm-kpi-grid" aria-label="Platform metrics">
            <article className="adm-kpi-card is-primary">
              <div className="adm-kpi-head">
                <span className="adm-kpi-label">total registered users</span>
                <Users size={17} strokeWidth={2.1} className="adm-kpi-icon" />
              </div>
              <p className="adm-kpi-value">{counts.totalUsers}</p>
              <p className="adm-kpi-meta">
                +{counts.newUsersLast7Days} last 7d · {counts.newUsersToday}{' '}
                today
              </p>
            </article>

            <article className="adm-kpi-card">
              <div className="adm-kpi-head">
                <span className="adm-kpi-label">verified sellers</span>
                <ShieldCheck
                  size={17}
                  strokeWidth={2.1}
                  className="adm-kpi-icon"
                />
              </div>
              <p className="adm-kpi-value">{counts.verifiedSellersCount}</p>
              <p className="adm-kpi-meta">
                out of {counts.hostsCount} host profiles ·{' '}
                {counts.termsAcceptedCount} terms accepted
              </p>
            </article>

            <article className="adm-kpi-card">
              <div className="adm-kpi-head">
                <span className="adm-kpi-label">active tickets</span>
                <Ticket size={17} strokeWidth={2.1} className="adm-kpi-icon" />
              </div>
              <p className="adm-kpi-value">{counts.ticketsActive}</p>
              <p className="adm-kpi-meta">
                {counts.ticketsOnHold} on hold · {counts.ticketsSold} sold ·{' '}
                {counts.ticketsTotal} total
              </p>
            </article>

            <article className="adm-kpi-card">
              <div className="adm-kpi-head">
                <span className="adm-kpi-label">urgent requests</span>
                <Zap size={17} strokeWidth={2.1} className="adm-kpi-icon" />
              </div>
              <p className="adm-kpi-value">{counts.urgentRequestsActive}</p>
              <p className="adm-kpi-meta">
                {counts.adminsCount} admin account
                {counts.adminsCount === 1 ? '' : 's'} · {counts.ticketsHidden}{' '}
                hidden
              </p>
            </article>
          </section>

          <section
            className="adm-modes-bar"
            aria-label="Active listings by category"
          >
            <span className="adm-modes-label">active by category</span>
            <div className="adm-modes-pills">
              {MODE_ORDER.map((mode) => (
                <span key={mode} className="adm-mode-stat">
                  <span className="adm-mode-name">{mode}</span>
                  <strong>{counts.byMode?.[mode] ?? 0}</strong>
                </span>
              ))}
            </div>
          </section>

          <section className="adm-users-section">
            <div className="adm-users-toolbar">
              <div>
                <h2 className="adm-section-title">
                  registered users ({allUsers.length})
                </h2>
                <p className="adm-section-sub">
                  merged supabase auth users &amp; host profiles
                </p>
              </div>

              <div className="adm-toolbar-controls">
                <div className="adm-filter-pills">
                  {[
                    { id: 'all', label: `all (${allUsers.length})` },
                    {
                      id: 'verified',
                      label: `verified (${
                        allUsers.filter((u) => u.whatsappVerified).length
                      })`,
                    },
                    {
                      id: 'admins',
                      label: `admins (${
                        allUsers.filter((u) => u.role === 'admin').length
                      })`,
                    },
                  ].map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      className={`adm-filter-btn ${
                        userFilter === pill.id ? 'is-active' : ''
                      }`}
                      onClick={() => setUserFilter(pill.id)}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>

                <div className="adm-search-box">
                  <Search size={14} strokeWidth={2.2} />
                  <input
                    type="search"
                    placeholder="search name, email, phone..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {filteredUsers.length === 0 ? (
              <div className="adm-empty-row">
                no users match the current filter.
              </div>
            ) : (
              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>user</th>
                      <th>role</th>
                      <th>whatsapp</th>
                      <th>provider</th>
                      <th>joined (IST)</th>
                      <th>last sign in</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((user) => (
                      <tr key={user.id}>
                        <td>
                          <div className="adm-user-cell">
                            <strong>{user.name}</strong>
                            <span>{user.email}</span>
                          </div>
                        </td>
                        <td>
                          <span
                            className={`adm-role-chip ${
                              user.role === 'admin' ? 'is-admin' : 'is-user'
                            }`}
                          >
                            {user.role}
                          </span>
                        </td>
                        <td>
                          <div className="adm-wa-cell">
                            {user.whatsappVerified ? (
                              <VerifiedSellerBadge variant="stamp" />
                            ) : (
                              <span className="adm-muted-tag">unverified</span>
                            )}
                            {user.phone ? (
                              <span className="adm-phone-sub">
                                +91 {user.phone}
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td>
                          <span className="adm-provider-pill">
                            {user.provider}
                          </span>
                        </td>
                        <td className="adm-date-cell">
                          {formatAdminDate(user.createdAt)}
                        </td>
                        <td className="adm-date-cell">
                          {formatAdminDate(user.lastSignInAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default AdminDashboardScreen;
