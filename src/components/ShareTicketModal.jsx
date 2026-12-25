import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Link2,
  Mail,
  MapPin,
  MessageCircle,
  Send,
  Share2,
  X,
} from 'lucide-react';
import SharpArrow from './SharpArrow';
import VerifiedSellerBadge from './VerifiedSellerBadge';
import {
  formatTicketCount,
  getFarePerSuffix,
  getTicketPricing,
  showsSeatClass,
  showsTicketCount,
} from '../utils/pricing';
import { isSwappableRouteMode } from '../utils/routeMatcher';
import { buildShortTicketUrl } from '../utils/ticketSlug';
import {
  buildEmailShareHref,
  buildFriendWhatsAppShareHref,
  buildPublicShareMessage,
  buildTelegramShareHref,
  formatDisplayDate,
  shareTicketListing,
} from '../utils/whatsappLinks';
import './ShareTicketModal.css';

function InstagramGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect
        x="3.2"
        y="3.2"
        width="17.6"
        height="17.6"
        rx="5"
        stroke="currentColor"
        strokeWidth="2.1"
      />
      <circle cx="12" cy="12" r="4.1" stroke="currentColor" strokeWidth="2.1" />
      <circle cx="17.4" cy="6.6" r="1.2" fill="currentColor" />
    </svg>
  );
}

function ShareTicketModal({ ticket, onClose }) {
  const [copiedMode, setCopiedMode] = useState('');

  useEffect(() => {
    if (!ticket) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [ticket, onClose]);

  if (!ticket) return null;

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const pricing = getTicketPricing(ticket);
  const fareSuffix = getFarePerSuffix(ticket.mode);
  const showCount = showsTicketCount(ticket.mode);
  const showClass = showsSeatClass(ticket.mode) && Boolean(ticket.seatClass);
  const shareUrl = buildShortTicketUrl(ticket);
  const shortUrl = shareUrl.replace(/^https?:\/\//, '');

  const metaParts = [
    ticket.serviceName,
    formatDisplayDate(ticket.date),
    showClass ? ticket.seatClass : '',
    showCount ? formatTicketCount(pricing.ticketCount, ticket.mode) : '',
  ].filter(Boolean);

  const handleCopy = async (mode) => {
    const textToCopy =
      mode === 'link' ? shareUrl : buildPublicShareMessage(ticket);
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedMode(mode);
      setTimeout(() => {
        setCopiedMode((prev) => (prev === mode ? '' : prev));
      }, 2400);
    } catch {
      setCopiedMode('');
    }
  };

  const handleInstagramShare = async () => {
    await handleCopy('ig');
    window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
  };

  const handleNativeShare = async () => {
    const res = await shareTicketListing(ticket);
    if (res.ok && res.method === 'copy') {
      setCopiedMode('link');
    }
  };

  return (
    <div
      className="stm-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stmModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="stm-card">
        <div className="stm-header">
          <div className="stm-head-copy">
            <h2 id="stmModalTitle" className="stm-title">
              share <span className="stm-accent">ticket</span>
            </h2>
            <p className="stm-subtitle">
              send this listing anywhere in seconds
            </p>
          </div>
          <button
            type="button"
            className="stm-x-btn"
            onClick={onClose}
            aria-label="Close share popup"
          >
            <X size={16} strokeWidth={2.2} />
          </button>
        </div>

        <div className="stm-ticket-card">
          <div className="stm-ticket-body">
            <div className="stm-ticket-top">
              <div className="stm-preview-badges">
                <span className="stm-mode-pill">{ticket.mode}</span>
                {pricing.hasDiscount ? (
                  <span className="stm-off-pill">
                    {pricing.discountPercent}% off
                  </span>
                ) : null}
              </div>
              {ticket.whatsappVerified === true ? (
                <VerifiedSellerBadge variant="stamp" />
              ) : null}
            </div>

            <div className="stm-route-row">
              {isSwappableRouteMode(ticket.mode) ? (
                <>
                  <span>{ticket.from}</span>
                  <SharpArrow className="stm-route-arrow" />
                  <span>{ticket.to}</span>
                </>
              ) : ticket.mode === 'voucher' ? (
                <>
                  <MapPin size={14} strokeWidth={2.3} className="stm-route-arrow" />
                  <span>{ticket.from}</span>
                  <span className="stm-venue-sep">·</span>
                  <span className="stm-venue-city">{ticket.to}</span>
                </>
              ) : (
                <>
                  <MapPin size={14} strokeWidth={2.3} className="stm-route-arrow" />
                  <span>{ticket.to}</span>
                  <span className="stm-venue-sep">·</span>
                  <span className="stm-venue-city">{ticket.from}</span>
                </>
              )}
            </div>

            <p className="stm-preview-meta">{metaParts.join(' · ')}</p>
          </div>

          <div className="stm-tear" aria-hidden="true">
            <span className="stm-tear-notch is-left" />
            <span className="stm-tear-dash" />
            <span className="stm-tear-notch is-right" />
          </div>

          <div className="stm-ticket-stub">
            <div className="stm-stub-price">
              {pricing.sellingPrice ? (
                <>
                  <strong className="stm-fare-main">
                    ₹{pricing.sellingPrice}
                  </strong>
                  {fareSuffix ? (
                    <span className="stm-fare-suffix">{fareSuffix}</span>
                  ) : null}
                  {pricing.hasDiscount ? (
                    <span className="stm-fare-orig">
                      ₹{pricing.originalPrice}
                    </span>
                  ) : null}
                </>
              ) : (
                <span className="stm-fare-suffix">direct transfer</span>
              )}
            </div>

            <span className="stm-stub-brand">
              catch <span className="stm-stub-brand-accent">your</span> ticket
            </span>
          </div>
        </div>

        <div className="stm-link-bar">
          <span className="stm-link-icon" aria-hidden="true">
            <Link2 size={14} strokeWidth={2.1} />
          </span>
          <span className="stm-link-text" title={shareUrl}>
            {shortUrl}
          </span>
          <button
            type="button"
            className={`stm-link-copy-btn ${
              copiedMode === 'link' ? 'is-copied' : ''
            }`}
            onClick={() => handleCopy('link')}
          >
            {copiedMode === 'link' ? (
              <>
                <Check size={13} strokeWidth={2.5} />
                <span>copied</span>
              </>
            ) : (
              <span>copy link</span>
            )}
          </button>
        </div>

        {copiedMode === 'ig' ? (
          <p className="stm-ig-hint" role="status">
            Caption &amp; link copied — paste in Instagram DM or Story link sticker!
          </p>
        ) : null}

        <div className="stm-share-grid">
          <a
            href={buildFriendWhatsAppShareHref(ticket)}
            target="_blank"
            rel="noreferrer"
            className="stm-action-card is-wa"
          >
            <span className="stm-action-icon" aria-hidden="true">
              <MessageCircle size={18} strokeWidth={2.1} />
            </span>
            <span className="stm-action-text">
              <span className="stm-action-title">WhatsApp</span>
              <span className="stm-action-sub">send formatted post</span>
            </span>
          </a>

          <button
            type="button"
            className={`stm-action-card is-ig ${
              copiedMode === 'ig' ? 'is-copied' : ''
            }`}
            onClick={handleInstagramShare}
          >
            <span className="stm-action-icon" aria-hidden="true">
              {copiedMode === 'ig' ? (
                <Check size={18} strokeWidth={2.4} />
              ) : (
                <InstagramGlyph />
              )}
            </span>
            <span className="stm-action-text">
              <span className="stm-action-title">
                {copiedMode === 'ig' ? 'Copied!' : 'Instagram'}
              </span>
              <span className="stm-action-sub">copy caption &amp; open</span>
            </span>
          </button>

          <a
            href={buildTelegramShareHref(ticket)}
            target="_blank"
            rel="noreferrer"
            className="stm-action-card is-tg"
          >
            <span className="stm-action-icon" aria-hidden="true">
              <Send size={17} strokeWidth={2.1} />
            </span>
            <span className="stm-action-text">
              <span className="stm-action-title">Telegram</span>
              <span className="stm-action-sub">share to channel</span>
            </span>
          </a>

          {canNativeShare ? (
            <button
              type="button"
              className="stm-action-card is-more"
              onClick={handleNativeShare}
            >
              <span className="stm-action-icon" aria-hidden="true">
                <Share2 size={17} strokeWidth={2.1} />
              </span>
              <span className="stm-action-text">
                <span className="stm-action-title">More apps</span>
                <span className="stm-action-sub">system share sheet</span>
              </span>
            </button>
          ) : (
            <a
              href={buildEmailShareHref(ticket)}
              className="stm-action-card is-more"
            >
              <span className="stm-action-icon" aria-hidden="true">
                <Mail size={17} strokeWidth={2.1} />
              </span>
              <span className="stm-action-text">
                <span className="stm-action-title">Email</span>
                <span className="stm-action-sub">send details</span>
              </span>
            </a>
          )}
        </div>

        <button
          type="button"
          className={`stm-copy-post-btn ${
            copiedMode === 'post' ? 'is-copied' : ''
          }`}
          onClick={() => handleCopy('post')}
        >
          {copiedMode === 'post' ? (
            <>
              <Check size={15} strokeWidth={2.4} />
              <span>ready-to-paste post copied</span>
            </>
          ) : (
            <>
              <Copy size={15} strokeWidth={2.1} />
              <span>copy full WhatsApp post</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default ShareTicketModal;
