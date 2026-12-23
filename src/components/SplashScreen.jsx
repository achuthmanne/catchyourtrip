import { useEffect, useState } from 'react';
import SharpArrow from './SharpArrow';
import './SplashScreen.css';

function SplashScreen({ onGetStarted, onOpenPrivacy }) {
  const [replayKey, setReplayKey] = useState(0);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const startAnimation = () => {
      if (cancelled) return;
      requestAnimationFrame(() => {
        if (!cancelled) setIsReady(true);
      });
    };

    const fallbackTimer = setTimeout(startAnimation, 300);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        clearTimeout(fallbackTimer);
        startAnimation();
      });
    }

    return () => {
      cancelled = true;
      clearTimeout(fallbackTimer);
    };
  }, [replayKey]);

  const handleReplay = () => {
    setIsReady(false);
    setReplayKey((prev) => prev + 1);
  };

  const handleButtonClick = (event) => {
    event.stopPropagation();
    if (onGetStarted) {
      onGetStarted();
    }
  };

  const handlePrivacyClick = (event) => {
    event.stopPropagation();
    if (onOpenPrivacy) {
      event.preventDefault();
      onOpenPrivacy();
    }
  };

  return (
    <main
      className="splash-screen"
      aria-label="catch your ticket"
      onClick={handleReplay}
    >
      <div
        key={replayKey}
        className={`splash-stage ${isReady ? 'is-playing' : ''}`}
      >
        <h1 className="splash-wordmark">
          <span className="word-item word-catch">catch</span>

          <span className="word-item word-your splash-wordmark-accent">
            your
            <svg
              className="splash-arc"
              viewBox="0 0 120 14"
              fill="none"
              aria-hidden="true"
            >
              <path
                className="splash-arc-path"
                d="M2 10 Q58 2 118 7"
                pathLength="100"
                stroke="#ef233c"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
          </span>

          <span className="word-item word-ticket">ticket</span>
        </h1>

        <div className="splash-cta-wrap">
          <button
            type="button"
            className="journey-cta"
            onClick={handleButtonClick}
          >
            <span className="journey-cta-label">get started</span>
            <span className="journey-cta-circle" aria-hidden="true">
              <SharpArrow className="journey-arrow journey-arrow-primary" />
              <SharpArrow className="journey-arrow journey-arrow-secondary" />
            </span>
          </button>
        </div>
      </div>

      <footer
        className="splash-footer"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="splash-purpose">
          India’s transparency-first peer-to-peer board for spare train, bus,
          cab, movie, event, hotel stay, and voucher deals — see verified
          sellers, live like &amp; scam-flag counts, and connect directly on
          WhatsApp.
        </p>
        <a
          href="/privacy"
          className="splash-privacy-link"
          onClick={handlePrivacyClick}
        >
          Privacy Policy
        </a>
      </footer>
    </main>
  );
}

export default SplashScreen;
