import { X } from 'lucide-react';
import { buildSeekerWhatsAppHref } from '../utils/whatsappLinks';
import SharpArrow from './SharpArrow';
import './SeekerSafetyModal.css';

function SeekerSafetyModal({ ticket, onClose }) {
  if (!ticket) return null;

  const waHref = buildSeekerWhatsAppHref(ticket);
  const hostName = ticket.hostName || 'the host';

  return (
    <div
      className="ssm-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ssmTitle"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose?.();
        }
      }}
    >
      <div className="ssm-card">
        <div className="ssm-head">
          <div className="ssm-head-left">
            <h2 id="ssmTitle" className="ssm-title">
              before you <span className="ssm-accent">chat</span>
            </h2>
            <p className="ssm-subtitle">
              you&apos;re connecting directly with <strong>{hostName}</strong>{' '}
              — zero platform fees.
            </p>
          </div>
          <button
            type="button"
            className="ssm-x-btn"
            onClick={onClose}
            aria-label="Close safety note"
          >
            <X size={16} strokeWidth={2.2} />
          </button>
        </div>

        <ul className="ssm-list">
          <li>
            <strong>Verify in chat:</strong> Ask the host for ticket, PNR, or
            voucher details before paying.
          </li>
          <li>
            <strong>Direct handover:</strong> Payments happen directly between
            you and the host (<em>catch your ticket</em> doesn&apos;t process
            payments).
          </li>
          <li>
            <strong>Here to help:</strong> Spot anything off? Tap{' '}
            <strong>Flag</strong> on the listing or email{' '}
            <a href="mailto:support@catchyourticket.in" className="ssm-inline-link">
              support@catchyourticket.in
            </a>
            .
          </li>
        </ul>

        <p className="ssm-terms-note">
          By continuing, you agree to our{' '}
          <a
            href="/terms"
            target="_blank"
            rel="noreferrer"
            className="ssm-terms-link"
          >
            Terms &amp; Conditions
          </a>
          .
        </p>

        <div className="ssm-actions">
          <button
            type="button"
            className="ssm-cancel-btn"
            onClick={onClose}
          >
            cancel
          </button>
          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            className="ssm-wa-btn"
            onClick={() => onClose?.()}
          >
            <span>open whatsapp</span>
            <span className="ssm-arrow-circle" aria-hidden="true">
              <SharpArrow className="ssm-arrow" />
            </span>
          </a>
        </div>
      </div>
    </div>
  );
}

export default SeekerSafetyModal;
