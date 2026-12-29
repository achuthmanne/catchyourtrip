import './NotFoundScreen.css';

function NotFoundScreen({ onBackHome }) {
  return (
    <main className="nf-screen">
      <div className="nf-box">
        <div className="nf-row">
          <h1 className="nf-code">404</h1>
          <span className="nf-sep" aria-hidden="true" />
          <p className="nf-msg">This page could not be found.</p>
        </div>
        {onBackHome ? (
          <button type="button" className="nf-home-btn" onClick={onBackHome}>
            Go home
          </button>
        ) : null}
      </div>
    </main>
  );
}

export default NotFoundScreen;
