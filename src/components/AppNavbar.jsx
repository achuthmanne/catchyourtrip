import './AppNavbar.css';

function getInitial(name) {
  if (!name || !name.trim()) return 'H';
  return name.trim().charAt(0).toUpperCase();
}

const HOST_TABS = [
  { id: 'host', label: 'host a ticket' },
  { id: 'my-tickets', label: 'my tickets', showCount: true },
];

const SEEKER_TABS = [];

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
      <div
        className={`app-navbar-inner ${tabs.length === 0 ? 'no-center-tabs' : ''}`}
      >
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
              ticket
            </span>
          </button>
        </div>

        {tabs.length > 0 ? (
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
        ) : null}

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
              <div className="nav-user-pill" title={currentUser.email || currentUser.name}>
                <span className="nav-user-avatar" aria-hidden="true">
                  {currentUser.avatarUrl ? (
                    <img
                      src={currentUser.avatarUrl}
                      alt=""
                      className="nav-user-avatar-img"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    getInitial(currentUser.name)
                  )}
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
