import { useEffect, useState } from 'react';
import './RoleSelectScreen.css';

const HEADLINE_PHRASES = [
  {
    prefix: 'how are you ',
    highlight: 'traveling',
    suffix: ' today?',
  },
  {
    prefix: "don't miss your ",
    highlight: 'flight, bus, or train',
    suffix: '.',
  },
  {
    prefix: 'have a spare ticket? ',
    highlight: "don't lose money",
    suffix: '.',
  },
];

function getFullText(phrase) {
  return phrase.prefix + phrase.highlight + phrase.suffix;
}

function RoleSelectScreen({ onBack, onSelectRole }) {
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [charCount, setCharCount] = useState(getFullText(HEADLINE_PHRASES[0]).length);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      return undefined;
    }

    const currentFull = getFullText(HEADLINE_PHRASES[phraseIndex]);
    let delay = isDeleting ? 24 : 46;

    if (!isDeleting && charCount === currentFull.length) {
      delay = 2200;
    } else if (isDeleting && charCount === 0) {
      delay = 260;
    }

    const timer = setTimeout(() => {
      if (!isDeleting && charCount === currentFull.length) {
        setIsDeleting(true);
        return;
      }

      if (isDeleting && charCount === 0) {
        setIsDeleting(false);
        setPhraseIndex((prev) => (prev + 1) % HEADLINE_PHRASES.length);
        return;
      }

      setCharCount((prev) => prev + (isDeleting ? -1 : 1));
    }, delay);

    return () => clearTimeout(timer);
  }, [phraseIndex, charCount, isDeleting]);

  const currentPhrase = HEADLINE_PHRASES[phraseIndex];
  const typedPrefix = currentPhrase.prefix.slice(0, charCount);
  const typedHighlight = currentPhrase.highlight.slice(
    0,
    Math.max(0, charCount - currentPhrase.prefix.length),
  );
  const typedSuffix = currentPhrase.suffix.slice(
    0,
    Math.max(
      0,
      charCount - currentPhrase.prefix.length - currentPhrase.highlight.length,
    ),
  );

  const handleChoose = (role) => {
    if (onSelectRole) {
      onSelectRole(role);
    }
  };

  return (
    <div className="role-screen">
      <header className="role-header">
        <button
          type="button"
          className="role-brand-btn"
          onClick={onBack}
          aria-label="Back to splash screen"
        >
          <span className="role-brand-text">
            catch{' '}
            <span className="role-brand-accent">
              your
              <svg
                className="role-brand-arc"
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
      </header>

      <main className="role-main">
        <div className="role-heading-wrap">
          <h1 className="role-title" aria-live="polite">
            <span>{typedPrefix}</span>
            {typedHighlight ? (
              <span className="role-title-highlight">{typedHighlight}</span>
            ) : null}
            <span>{typedSuffix}</span>
            <span className="role-typing-caret" aria-hidden="true" />
          </h1>
          <p className="role-subtitle">
            pick your path to continue — you can switch anytime inside.
          </p>
        </div>

        <div className="role-cards-grid">
          <button
            type="button"
            className="role-card"
            onClick={() => handleChoose('seeker')}
          >
            <div className="role-card-content">
              <div className="role-card-top">
                <div className="role-icon-box role-icon-seeker" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <circle
                      cx="11"
                      cy="11"
                      r="6.5"
                      stroke="currentColor"
                      strokeWidth="1.75"
                    />
                    <path
                      d="M16 16L20.5 20.5"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                    />
                    <path
                      d="M8.5 11H13.5M11 8.5V13.5"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
                <span className="role-badge role-badge-neutral">need a ticket</span>
              </div>

              <div className="role-card-body">
                <h2 className="role-card-title">ticket seeker</h2>
                <p className="role-card-desc">
                  need an urgent train, bus, or flight seat? browse verified
                  listings and connect directly on whatsapp.
                </p>
              </div>

              <div className="role-card-meta">
                <span className="role-chip">train · bus · flight</span>
                <span className="role-chip">instant whatsapp dm</span>
              </div>
            </div>

            <div className="ticket-tear-row" aria-hidden="true">
              <span className="ticket-notch-inward ticket-notch-left" />
              <span className="ticket-dash-line" />
              <span className="ticket-notch-inward ticket-notch-right" />
            </div>

            <div className="role-card-footer">
              <div className="ticket-stub-left">
                <svg
                  className="ticket-barcode"
                  viewBox="0 0 38 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M1 2V14M4 2V14M8 2V14M10 2V14M14 2V14M17 2V14M19 2V14M23 2V14M26 2V14M28 2V14M32 2V14M36 2V14"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="role-action-text">find a ticket</span>
              </div>
              <span className="role-arrow-circle" aria-hidden="true">
                <svg
                  className="role-arrow role-arrow-primary"
                  viewBox="0 0 20 20"
                  fill="none"
                >
                  <path
                    d="M4.5 10H15.5M15.5 10L10.75 5.25M15.5 10L10.75 14.75"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <svg
                  className="role-arrow role-arrow-secondary"
                  viewBox="0 0 20 20"
                  fill="none"
                >
                  <path
                    d="M4.5 10H15.5M15.5 10L10.75 5.25M15.5 10L10.75 14.75"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </div>
          </button>

          <button
            type="button"
            className="role-card"
            onClick={() => handleChoose('host')}
          >
            <div className="role-card-content">
              <div className="role-card-top">
                <div className="role-icon-box role-icon-host" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path
                      d="M4 8.5C4 7.39543 4.89543 6.5 6 6.5H18C19.1046 6.5 20 7.39543 20 8.5V10.2C19.1 10.4 18.4 11.15 18.4 12C18.4 12.85 19.1 13.6 20 13.8V15.5C20 16.6046 19.1046 17.5 18 17.5H6C4.89543 17.5 4 16.6046 4 15.5V13.8C4.9 13.6 5.6 12.85 5.6 12C5.6 11.15 4.9 10.4 4 10.2V8.5Z"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M10 12H14M12 10V14"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
                <span className="role-badge role-badge-accent">have a spare seat</span>
              </div>

              <div className="role-card-body">
                <h2 className="role-card-title">ticket host</h2>
                <p className="role-card-desc">
                  plans changed or holding an extra seat? share your ticket at
                  original price so no journey goes missed.
                </p>
              </div>

              <div className="role-card-meta">
                <span className="role-chip">smart whatsapp paste</span>
                <span className="role-chip">original fare badge</span>
              </div>
            </div>

            <div className="ticket-tear-row" aria-hidden="true">
              <span className="ticket-notch-inward ticket-notch-left" />
              <span className="ticket-dash-line" />
              <span className="ticket-notch-inward ticket-notch-right" />
            </div>

            <div className="role-card-footer">
              <div className="ticket-stub-left">
                <svg
                  className="ticket-barcode"
                  viewBox="0 0 38 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M1 2V14M4 2V14M8 2V14M10 2V14M14 2V14M17 2V14M19 2V14M23 2V14M26 2V14M28 2V14M32 2V14M36 2V14"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="role-action-text">host a ticket</span>
              </div>
              <span className="role-arrow-circle" aria-hidden="true">
                <svg
                  className="role-arrow role-arrow-primary"
                  viewBox="0 0 20 20"
                  fill="none"
                >
                  <path
                    d="M4.5 10H15.5M15.5 10L10.75 5.25M15.5 10L10.75 14.75"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <svg
                  className="role-arrow role-arrow-secondary"
                  viewBox="0 0 20 20"
                  fill="none"
                >
                  <path
                    d="M4.5 10H15.5M15.5 10L10.75 5.25M15.5 10L10.75 14.75"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </div>
          </button>
        </div>
      </main>
    </div>
  );
}

export default RoleSelectScreen;
