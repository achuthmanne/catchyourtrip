import { useEffect, useState } from 'react';
import { Bug, CheckCircle2, X } from 'lucide-react';
import './FeedbackWidget.css';

const FEEDBACK_CATEGORIES = [
  { key: 'bug', label: 'bug / error' },
  { key: 'ui_mobile', label: 'ui / mobile issue' },
  { key: 'suggestion', label: 'suggestion' },
  { key: 'other', label: 'other' },
];

export default function FeedbackWidget({ currentUser, route }) {
  const [open, setOpen] = useState(false);
  const currentScreen = route?.screen || '';
  const [expandedScreen, setExpandedScreen] = useState('');
  const expanded = Boolean(currentScreen) && expandedScreen === currentScreen;
  const [category, setCategory] = useState('bug');
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');
  const [hp, setHp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const defaultContact =
    currentUser?.email ||
    (currentUser?.phone ? `+91 ${currentUser.phone}` : '');

  useEffect(() => {
    if (!currentScreen) return undefined;
    const openTimer = setTimeout(() => {
      setExpandedScreen(currentScreen);
    }, 2400);
    const closeTimer = setTimeout(() => {
      setExpandedScreen('');
    }, 6800);

    return () => {
      clearTimeout(openTimer);
      clearTimeout(closeTimer);
    };
  }, [currentScreen]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, submitting]);

  const handleOpen = () => {
    setError('');
    setSubmitted(false);
    if (!contact && defaultContact) {
      setContact(defaultContact);
    }
    setOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const cleanMsg = message.trim();
    if (cleanMsg.length < 5) {
      setError('please describe the bug or feedback (at least 5 characters).');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          message: cleanMsg,
          contact: contact.trim(),
          pagePath: `${window.location.pathname}${window.location.search}`,
          screen: route?.screen || '',
          mode: route?.mode || '',
          viewport: `${window.innerWidth}x${window.innerHeight}`,
          userName: currentUser?.name || '',
          userEmail: currentUser?.email || '',
          hp,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data?.ok) {
        setError(
          data?.error ||
            'could not submit right now — email support@catchyourticket.in.',
        );
        return;
      }

      setSubmitted(true);
      setMessage('');
    } catch {
      setError('network error — please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className={`fb-fab ${expanded ? 'is-expanded' : ''}`}
        onClick={handleOpen}
        aria-label="Report a bug or share feedback"
        title="Report a bug or share feedback"
      >
        <span className="fb-fab-icon" aria-hidden="true">
          <Bug size={18} strokeWidth={2.2} />
        </span>
        <span className="fb-fab-label">
          <span className="fb-fab-text">report a bug</span>
        </span>
      </button>

      {open ? (
        <div
          className="fb-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fbModalTitle"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) {
              setOpen(false);
            }
          }}
        >
          <div className="fb-card">
            <button
              type="button"
              className="fb-close-btn"
              onClick={() => !submitting && setOpen(false)}
              aria-label="Close feedback modal"
            >
              <X size={16} strokeWidth={2.2} />
            </button>

            {submitted ? (
              <div className="fb-success">
                <span className="fb-success-icon" aria-hidden="true">
                  <CheckCircle2 size={28} strokeWidth={2} />
                </span>
                <h2 id="fbModalTitle" className="fb-title">
                  thank <span className="fb-accent">you!</span>
                </h2>
                <p className="fb-subtitle">
                  your report reached our team at{' '}
                  <strong>support@catchyourticket.in</strong>. we review every
                  note carefully to improve the platform.
                </p>
                <button
                  type="button"
                  className="fb-submit-btn fb-done-btn"
                  onClick={() => setOpen(false)}
                >
                  done
                </button>
              </div>
            ) : (
              <>
                <div className="fb-head">
                  <h2 id="fbModalTitle" className="fb-title">
                    report a <span className="fb-accent">bug</span>
                  </h2>
                  <p className="fb-subtitle">
                    spotted an issue or have a suggestion? tell us directly — we
                    fix bugs fast.
                  </p>
                </div>

                <form className="fb-form" onSubmit={handleSubmit}>
                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    className="fb-hp"
                    value={hp}
                    onChange={(e) => setHp(e.target.value)}
                    aria-hidden="true"
                  />

                  <div
                    className="fb-chips"
                    role="radiogroup"
                    aria-label="Feedback category"
                  >
                    {FEEDBACK_CATEGORIES.map((item) => {
                      const active = category === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          className={`fb-chip ${active ? 'is-active' : ''}`}
                          onClick={() => setCategory(item.key)}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="fb-field">
                    <label className="fb-label" htmlFor="fbMessage">
                      what happened or what should we improve?
                    </label>
                    <textarea
                      id="fbMessage"
                      rows={4}
                      maxLength={1500}
                      className="fb-textarea"
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="e.g. button alignment on mobile, page didn't update, or feature idea..."
                    />
                  </div>

                  <div className="fb-field">
                    <label className="fb-label" htmlFor="fbContact">
                      your email or whatsapp (optional)
                    </label>
                    <input
                      id="fbContact"
                      type="text"
                      maxLength={140}
                      className="fb-input"
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      placeholder="so we can reply once fixed"
                    />
                  </div>

                  {error ? <p className="fb-error">{error}</p> : null}

                  <div className="fb-actions">
                    <button
                      type="button"
                      className="fb-cancel-btn"
                      disabled={submitting}
                      onClick={() => setOpen(false)}
                    >
                      cancel
                    </button>
                    <button
                      type="submit"
                      className="fb-submit-btn"
                      disabled={submitting}
                    >
                      {submitting ? 'sending...' : 'send report'}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
