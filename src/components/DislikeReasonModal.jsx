import { useEffect, useState } from 'react';
import { DISLIKE_REASONS } from '../data/votesStore';
import './DislikeReasonModal.css';

function DislikeReasonModal({ ticket, submitting = false, onClose, onSubmit }) {
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!ticket) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [ticket, submitting, onClose]);

  if (!ticket) return null;

  const handleFormSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    if (!reason) {
      setError('please select a reason to continue.');
      return;
    }

    setError('');
    const res = await onSubmit(reason, note);
    if (res && !res.ok) {
      setError(res.error || 'could not submit feedback — please try again.');
    }
  };

  return (
    <div
      className="drm-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drmModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div className="drm-card">
        <div className="drm-head">
          <h2 id="drmModalTitle" className="drm-title">
            report <span className="drm-accent">issue</span>
          </h2>
          <p className="drm-subtitle">
            {ticket.serviceName} · {ticket.from} → {ticket.to}
          </p>
        </div>

        <form className="drm-form" onSubmit={handleFormSubmit}>
          <div className="drm-options" role="radiogroup" aria-label="Report reason">
            {DISLIKE_REASONS.map((opt) => {
              const selected = reason === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`drm-option ${selected ? 'is-selected' : ''}`}
                  onClick={() => {
                    setReason(opt.key);
                    if (error) setError('');
                  }}
                >
                  <span className="drm-radio-dot" aria-hidden="true">
                    <span className="drm-radio-inner" />
                  </span>
                  <span className="drm-option-copy">
                    <strong className="drm-option-label">{opt.label}</strong>
                    <span className="drm-option-hint">{opt.hint}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="drm-note-wrap">
            <label className="drm-note-label" htmlFor="dislikeReasonNote">
              additional note (optional)
            </label>
            <input
              id="dislikeReasonNote"
              type="text"
              maxLength={140}
              className="drm-note-input"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. asked advance money, wrong journey date..."
            />
          </div>

          {error ? <p className="drm-error">{error}</p> : null}

          <div className="drm-actions">
            <button
              type="button"
              className="drm-cancel-btn"
              disabled={submitting}
              onClick={onClose}
            >
              cancel
            </button>
            <button
              type="submit"
              className="drm-submit-btn"
              disabled={submitting}
            >
              {submitting ? 'submitting...' : 'submit feedback'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default DislikeReasonModal;
