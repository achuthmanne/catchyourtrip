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
              a quick <span className="ssm-accent">safety</span> note
            </h2>
            <p className="ssm-subtitle">
              you&apos;re connecting directly with <strong>{hostName}</strong> on
              whatsapp.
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
            <strong>Verify before paying:</strong> Confirm travel or expiry
            dates, live PNR/booking status, or voucher details directly with the
            host before sending any money.
          </li>
          <li>
            <strong>Direct P2P deal only:</strong> <em>catch your ticket</em> has
            no involvement in payments, refunds, or handovers — pay only after
            you verify everything.
          </li>
          <li>
            <strong>Spot anything suspicious?</strong> Use the{' '}
            <strong>Flag</strong> button on the listing or write to{' '}
            <a href="mailto:support@catchyourticket.in" className="ssm-inline-link">
              support@catchyourticket.in
            </a>
            .
          </li>
        </ul>

        <p className="ssm-terms-note">
          By continuing, you acknowledge our{' '}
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
            <span>continue to whatsapp</span>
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
