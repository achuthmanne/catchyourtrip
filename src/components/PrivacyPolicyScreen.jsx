import SharpArrow from './SharpArrow';
import './PrivacyPolicyScreen.css';

function PrivacyPolicyScreen({ onBackHome }) {
  return (
    <div className="privacy-screen">
      <header className="privacy-header">
        <button
          type="button"
          className="privacy-brand-btn"
          onClick={onBackHome}
          aria-label="Back to home"
        >
          <span className="privacy-brand-text">
            catch{' '}
            <span className="privacy-brand-accent">
              your
              <svg
                className="privacy-brand-arc"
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

        <button
          type="button"
          className="privacy-back-btn"
          onClick={onBackHome}
        >
          <SharpArrow direction="left" className="privacy-back-arrow" />
          <span>back to home</span>
        </button>
      </header>

      <main className="privacy-main">
        <article className="privacy-card">
          <span className="privacy-eyebrow">catchyourticket.in</span>
          <h1 className="privacy-title">
            privacy <span className="privacy-title-accent">policy</span>
          </h1>
          <p className="privacy-updated">last updated: december 22, 2026</p>

          <section className="privacy-section">
            <h2>1. information we collect</h2>
            <p>
              when you create an account or sign in with google on{' '}
              <strong>catch your ticket</strong>, we receive your name, email
              address, and profile picture solely to identify your host account.
              when you post a ticket listing, you also provide journey details
              and your whatsapp contact number so interested seekers can reach
              you directly.
            </p>
          </section>

          <section className="privacy-section">
            <h2>2. how we use your information</h2>
            <p>
              we use your account details to authenticate your session, let you
              manage or delete your listings, prevent spam and unauthorized
              reselling, and display your public ticket details (excluding your
              email address) to seekers searching matching routes.
            </p>
          </section>

          <section className="privacy-section">
            <h2>3. automatic expiry & data deletion</h2>
            <p>
              ticket listings automatically expire and are removed after the
              listed journey date passes. you can also mark a listing as sold,
              place it on hold, or permanently delete it anytime from your{' '}
              <strong>my tickets</strong> tab.
            </p>
          </section>

          <section className="privacy-section">
            <h2>4. third-party services</h2>
            <p>
              we use google oauth and supabase authentication & database
              services to store and protect account sessions securely. we never
              sell or rent your personal email or phone number to third-party
              marketers.
            </p>
          </section>

          <section className="privacy-section">
            <h2>5. contact us</h2>
            <p>
              for privacy questions or account deletion requests, email us at{' '}
              <a
                href="mailto:achuthchowdary96@gmail.com"
                className="privacy-link"
              >
                achuthchowdary96@gmail.com
              </a>
              .
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}

export default PrivacyPolicyScreen;
