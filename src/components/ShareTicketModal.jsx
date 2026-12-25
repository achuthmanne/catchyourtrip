import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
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
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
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
  const shareUrl = buildShortTicketUrl(ticket);
  const shortUrl = shareUrl.replace(/^https?:\/\//, '');

  const handleCopy = async (mode) => {
    const textToCopy =
      mode === 'link' ? shareUrl : buildPublicShareMessage(ticket);
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedMode(mode);
      setTimeout(() => {
        setCopiedMode((prev) => (prev === mode ? '' : prev));
      }, 2200);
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
            <div className="stm-brand-row" aria-label="catch your ticket">
              <span className="stm-brand-text">
                catch{' '}
                <span className="stm-brand-accent">
                  your
                  <svg
                    className="stm-brand-arc"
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
            </div>
            <h2 id="stmModalTitle" className="stm-title">
              share this <span className="stm-accent">listing</span>
            </h2>
            <p className="stm-subtitle">
              send to friends, instagram, or college groups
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

        <div className="stm-preview">
          <div className="stm-preview-badges">
            <span className="stm-mode-pill">{ticket.mode}</span>
            {pricing.sellingPrice ? (
              <span className="stm-price-pill">
                ₹{pricing.sellingPrice}
                {fareSuffix ? `/${fareSuffix.slice(2)}` : ''}
              </span>
            ) : null}
            {pricing.hasDiscount ? (
              <span className="stm-off-pill">{pricing.discountPercent}% off</span>
            ) : null}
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

          <div className="stm-preview-foot">
            <p className="stm-preview-meta">
              {ticket.serviceName} · {formatDisplayDate(ticket.date)}
              {showCount
                ? ` · ${formatTicketCount(pricing.ticketCount, ticket.mode)}`
                : ''}
            </p>
            <span className="stm-preview-domain">catchyourticket.in</span>
          </div>
        </div>

        <div className="stm-link-bar">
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
            Post &amp; link copied — paste directly in Instagram DM or Story link sticker!
          </p>
        ) : null}

        <div className="stm-share-grid">
          <a
            href={buildFriendWhatsAppShareHref(ticket)}
            target="_blank"
            rel="noreferrer"
            className="stm-tile is-wa"
          >
            <span className="stm-tile-icon" aria-hidden="true">
              <MessageCircle size={20} strokeWidth={2.1} />
            </span>
            <span className="stm-tile-label">WhatsApp</span>
          </a>

          <button
            type="button"
            className={`stm-tile is-ig ${copiedMode === 'ig' ? 'is-copied' : ''}`}
            onClick={handleInstagramShare}
          >
            <span className="stm-tile-icon" aria-hidden="true">
              {copiedMode === 'ig' ? (
                <Check size={20} strokeWidth={2.4} />
              ) : (
                <InstagramGlyph />
              )}
            </span>
            <span className="stm-tile-label">
              {copiedMode === 'ig' ? 'Copied!' : 'Instagram'}
            </span>
          </button>

          <a
            href={buildTelegramShareHref(ticket)}
            target="_blank"
            rel="noreferrer"
            className="stm-tile is-tg"
          >
            <span className="stm-tile-icon" aria-hidden="true">
              <Send size={19} strokeWidth={2.1} />
            </span>
            <span className="stm-tile-label">Telegram</span>
          </a>

          <button
            type="button"
            className={`stm-tile is-copy ${
              copiedMode === 'post' ? 'is-copied' : ''
            }`}
            onClick={() => handleCopy('post')}
          >
            <span className="stm-tile-icon" aria-hidden="true">
              {copiedMode === 'post' ? (
                <Check size={20} strokeWidth={2.4} />
              ) : (
                <Copy size={19} strokeWidth={2.1} />
              )}
            </span>
            <span className="stm-tile-label">
              {copiedMode === 'post' ? 'Copied' : 'Copy Post'}
            </span>
          </button>

          {canNativeShare ? (
            <button
              type="button"
              className="stm-tile is-more"
              onClick={handleNativeShare}
            >
              <span className="stm-tile-icon" aria-hidden="true">
                <Share2 size={19} strokeWidth={2.1} />
              </span>
              <span className="stm-tile-label">More Apps</span>
            </button>
          ) : (
            <a
              href={buildEmailShareHref(ticket)}
              className="stm-tile is-more"
            >
              <span className="stm-tile-icon" aria-hidden="true">
                <Mail size={19} strokeWidth={2.1} />
              </span>
              <span className="stm-tile-label">Email</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export default ShareTicketModal;
