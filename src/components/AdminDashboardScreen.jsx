import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, RefreshCw, Search } from 'lucide-react';
import { fetchAdminMetrics } from '../data/adminStore';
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

function formatJoinedDate(isoStr) {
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

function getUserInitial(name, email) {
  const source = String(name || email || 'U').trim();
  return source ? source.charAt(0).toUpperCase() : 'U';
}

function AdminDashboardScreen({ currentUser, onBackHome }) {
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
      document.title = 'Users & Overview · catch your ticket';
    }
  }, [metrics]);

  const allUsers = useMemo(
    () => (Array.isArray(metrics?.users) ? metrics.users : []),
    [metrics],
  );

  const verifiedTotal = useMemo(
    () => allUsers.filter((u) => u.whatsappVerified).length,
    [allUsers],
  );

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allUsers.filter((user) => {
      if (userFilter === 'verified' && !user.whatsappVerified) return false;
      if (!q) return true;
      return (
        String(user.name || '').toLowerCase().includes(q) ||
        String(user.email || '').toLowerCase().includes(q) ||
        String(user.phone || '').toLowerCase().includes(q)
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
    <div className="adm-page">
      <header className="adm-topbar">
        <div className="adm-topbar-inner">
          <div className="adm-brand-left">
            <button
              type="button"
              className="adm-brand-btn"
              onClick={onBackHome}
            >
              <span className="adm-wordmark">
                catch <span className="adm-wordmark-red">your</span> ticket
              </span>
            </button>
            <span className="adm-tag">admin</span>
          </div>

          <div className="adm-topbar-right">
            <button
              type="button"
              className="adm-pill-btn"
              onClick={loadDashboard}
              disabled={loading}
            >
              <RefreshCw
                size={14}
                strokeWidth={2.2}
                className={loading ? 'adm-spin' : ''}
              />
              <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
            </button>
            <button
              type="button"
              className="adm-pill-btn"
              onClick={onBackHome}
            >
              <SharpArrow direction="left" className="adm-arrow-sm" />
              <span>Back to site</span>
            </button>
          </div>
        </div>
      </header>

      <main className="adm-container">
        <section className="adm-stats-grid" aria-label="Key numbers">
          <div className="adm-stat-card is-highlight">
            <span className="adm-stat-label">Total Users</span>
            <div className="adm-stat-row">
              <strong className="adm-stat-number">{counts.totalUsers}</strong>
              {counts.newUsersLast7Days > 0 ? (
                <span className="adm-growth-badge">
                  +{counts.newUsersLast7Days} this week
                </span>
              ) : null}
            </div>
            <p className="adm-stat-note">
              {counts.newUsersToday > 0
                ? `${counts.newUsersToday} joined today`
                : 'Registered Google & email accounts'}
            </p>
          </div>

          <div className="adm-stat-card">
            <span className="adm-stat-label">Verified WhatsApp Sellers</span>
            <div className="adm-stat-row">
              <strong className="adm-stat-number">
                {counts.verifiedSellersCount}
              </strong>
            </div>
            <p className="adm-stat-note">
              Out of {counts.totalUsers} registered users
            </p>
          </div>

          <div className="adm-stat-card">
            <span className="adm-stat-label">Live Tickets</span>
            <div className="adm-stat-row">
              <strong className="adm-stat-number">{counts.ticketsActive}</strong>
            </div>
            <p className="adm-stat-note">
              {counts.ticketsSold} marked sold · {counts.urgentRequestsActive}{' '}
              urgent requests
            </p>
          </div>
        </section>

        <section className="adm-categories" aria-label="Live tickets by category">
          <span className="adm-cat-heading">Live by category</span>
          <div className="adm-cat-list">
            {MODE_LABELS.map(({ key, label }) => {
              const count = counts.byMode?.[key] ?? 0;
              return (
                <div
                  key={key}
                  className={`adm-cat-item ${count > 0 ? 'has-items' : ''}`}
                >
                  <span>{label}</span>
                  <strong>{count}</strong>
                </div>
              );
            })}
          </div>
        </section>

        <section className="adm-users-panel" aria-label="Users directory">
          <div className="adm-panel-head">
            <div className="adm-panel-title-wrap">
              <h1 className="adm-panel-title">Users</h1>
              <span className="adm-panel-count">{filteredUsers.length}</span>
            </div>

            <div className="adm-panel-controls">
              <div className="adm-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={userFilter === 'all'}
                  className={`adm-tab ${userFilter === 'all' ? 'is-active' : ''}`}
                  onClick={() => setUserFilter('all')}
                >
                  All ({allUsers.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={userFilter === 'verified'}
                  className={`adm-tab ${
                    userFilter === 'verified' ? 'is-active' : ''
                  }`}
                  onClick={() => setUserFilter('verified')}
                >
                  Verified ({verifiedTotal})
                </button>
              </div>

              <label className="adm-search">
                <Search size={15} strokeWidth={2} />
                <input
                  type="search"
                  placeholder="Search name, email or phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </label>
            </div>
          </div>

          {filteredUsers.length === 0 ? (
            <p className="adm-empty">No users found for this search.</p>
          ) : (
            <ul className="adm-user-list">
              {filteredUsers.map((user) => (
                <li key={user.id} className="adm-user-row">
                  <div className="adm-user-left">
                    <span className="adm-avatar" aria-hidden="true">
                      {getUserInitial(user.name, user.email)}
                    </span>
                    <div className="adm-user-info">
                      <div className="adm-name-line">
                        <span className="adm-user-name">{user.name}</span>
                        {user.role === 'admin' ? (
                          <span className="adm-owner-chip">owner</span>
                        ) : null}
                      </div>
                      <span className="adm-user-sub">{user.email}</span>
                    </div>
                  </div>

                  <div className="adm-user-right">
                    <div className="adm-status-col">
                      {user.whatsappVerified ? (
                        <span className="adm-verified-pill">
                          <CheckCircle2 size={13} strokeWidth={2.3} />
                          <span>
                            {user.phone ? `+91 ${user.phone}` : 'Verified'}
                          </span>
                        </span>
                      ) : user.phone ? (
                        <span className="adm-phone-plain">+91 {user.phone}</span>
                      ) : (
                        <span className="adm-unverified-text">
                          No WhatsApp yet
                        </span>
                      )}
                    </div>

                    <span className="adm-joined-date">
                      Joined {formatJoinedDate(user.createdAt)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}

export default AdminDashboardScreen;
