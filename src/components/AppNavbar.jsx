import './AppNavbar.css';

function getInitial(name) {
  if (!name || !name.trim()) return 'H';
  return name.trim().charAt(0).toUpperCase();
}

const HOST_TABS = [
  { id: 'host', label: 'host a ticket' },
  { id: 'my-tickets', label: 'my tickets', showCount: true },
  { id: 'plan-trip', label: 'plan a trip' },
];

const SEEKER_TABS = [
  { id: 'browse', label: 'find tickets' },
  { id: 'requests', label: 'urgent requests' },
  { id: 'plan-trip', label: 'plan a trip' },
];

function AppNavbar({
  variant = 'host',
  activeTab = 'host',
  onTabChange,
  ticketCount = 0,
  currentUser,
  onSignIn,
  onSwitchPath,
  onSignOut,
  onBackHome,
}) {
  const tabs = variant === 'seeker' ? SEEKER_TABS : HOST_TABS;

  return (
    <header className="app-navbar">
      <div className="app-navbar-inner">
        <div className="app-navbar-left">
          <button
            type="button"
            className="nav-brand-btn"
            onClick={onBackHome}
            aria-label="Back to splash screen"
          >
            <span className="nav-brand-text">
              catch{' '}
              <span className="nav-brand-accent">
                your
                <svg
                  className="nav-brand-arc"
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
              trip
            </span>
          </button>
        </div>

        <nav className="app-navbar-center" aria-label="Primary navigation">
          <div className="nav-tabs-pill" role="tablist">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                className={`nav-tab-btn ${activeTab === tab.id ? 'is-active' : ''}`}
                onClick={() => onTabChange?.(tab.id)}
              >
                <span>{tab.label}</span>
                {tab.showCount && ticketCount > 0 ? (
                  <span className="nav-tab-count">{ticketCount}</span>
                ) : null}
              </button>
            ))}
          </div>
        </nav>

        <div className="app-navbar-right">
          <button
            type="button"
            className="nav-ghost-btn"
            onClick={onSwitchPath}
          >
            switch path
          </button>

          {currentUser ? (
            <>
              <div className="nav-user-pill" title={currentUser.name}>
                <span className="nav-user-avatar" aria-hidden="true">
                  {getInitial(currentUser.name)}
                </span>
                <span className="nav-user-name">{currentUser.name}</span>
              </div>

              <button
                type="button"
                className="nav-signout-btn"
                onClick={onSignOut}
              >
                sign out
              </button>
            </>
          ) : onSignIn ? (
            <button
              type="button"
              className="nav-ghost-btn"
              onClick={onSignIn}
            >
              sign in
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
}

export default AppNavbar;
