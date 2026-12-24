import { useState } from 'react';
import { Check, X } from 'lucide-react';
import SharpArrow from './SharpArrow';
import './HostTermsModal.css';

function HostTermsModal({
  open,
  mode = 'train',
  submitting = false,
  error = '',
  onClose,
  onAccept,
}) {
  const [checked, setChecked] = useState(false);

  if (!open) return null;

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!checked || submitting) return;
    onAccept?.();
  };

  return (
    <div
      className="htm-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="htmTitle"
      onClick={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          onClose?.();
        }
      }}
    >
      <div className="htm-card">
        <div className="htm-head">
          <div className="htm-head-left">
            <h2 id="htmTitle" className="htm-title">
              quick <span className="htm-accent">check</span> before publish
            </h2>
            <p className="htm-subtitle">
              one-time confirmation — please review once before going live.
            </p>
          </div>
          <button
            type="button"
            className="htm-x-btn"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close agreement dialog"
          >
            <X size={16} strokeWidth={2.2} />
          </button>
        </div>

        <form className="htm-form" onSubmit={handleSubmit}>
          <ul className="htm-list">
            <li>
              <strong>Direct money dealing:</strong> All payments &amp; handovers
              stay strictly between you and the seeker — this platform holds zero
              payment responsibility.
            </li>
            <li>
              <strong>Honest pricing &amp; rules:</strong> List real prices (no fake
              inflated discounts). Misleading listings can be flagged &amp; auto-hidden.
            </li>
            {mode === 'train' ? (
              <li>
                <strong>Train compliance:</strong> Follow Indian Railways / IRCTC
                rules (no commercial profiteering; max 3 active train tickets).
              </li>
            ) : null}
          </ul>

          <label className={`htm-check-row ${checked ? 'is-checked' : ''}`}>
            <input
              type="checkbox"
              className="htm-checkbox-native"
              checked={checked}
              onChange={(event) => setChecked(event.target.checked)}
              disabled={submitting}
            />
            <span className="htm-checkbox-box" aria-hidden="true">
              {checked ? <Check size={12} strokeWidth={3} /> : null}
            </span>
            <span className="htm-check-text">
              I agree to the{' '}
              <a
                href="/terms"
                target="_blank"
                rel="noreferrer"
                className="htm-terms-link"
                onClick={(event) => event.stopPropagation()}
              >
                Terms &amp; Conditions
              </a>{' '}
              and take responsibility for my listing.
            </span>
          </label>

          {error ? <p className="htm-error">{error}</p> : null}

          <div className="htm-actions">
            <button
              type="button"
              className="htm-cancel-btn"
              onClick={onClose}
              disabled={submitting}
            >
              cancel
            </button>
            <button
              type="submit"
              className="htm-submit-btn"
              disabled={!checked || submitting}
            >
              <span>{submitting ? 'publishing...' : 'agree & publish'}</span>
              <span className="htm-arrow-circle" aria-hidden="true">
                <SharpArrow className="htm-arrow" />
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default HostTermsModal;
