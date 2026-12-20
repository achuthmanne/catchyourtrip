import './AppNavbar.css';

function getInitial(name) {
  if (!name || !name.trim()) return 'H';
  return name.trim().charAt(0).toUpperCase();
}

function AppNavbar({
  activeTab = 'host',
  onTabChange,
  ticketCount = 0,
  currentUser,
  onSwitchPath,
  onSignOut,
  onBackHome,
}) {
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
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'host'}
              className={`nav-tab-btn ${activeTab === 'host' ? 'is-active' : ''}`}
              onClick={() => onTabChange?.('host')}
            >
              host a ticket
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'my-tickets'}
              className={`nav-tab-btn ${activeTab === 'my-tickets' ? 'is-active' : ''}`}
              onClick={() => onTabChange?.('my-tickets')}
            >
              <span>my tickets</span>
              {ticketCount > 0 ? (
                <span className="nav-tab-count">{ticketCount}</span>
              ) : null}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'plan-trip'}
              className={`nav-tab-btn ${activeTab === 'plan-trip' ? 'is-active' : ''}`}
              onClick={() => onTabChange?.('plan-trip')}
            >
              plan a trip
            </button>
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
              <div className="nav-user-pill">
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
          ) : null}
        </div>
      </div>
    </header>
  );
}

export default AppNavbar;
