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
import {
  formatTicketCount,
  getFarePerSuffix,
  getTicketPricing,
  showsTicketCount,
} from '../utils/pricing';
import { isSwappableRouteMode } from '../utils/routeMatcher';
import { buildTicketAbsoluteUrl } from '../utils/ticketSlug';
import {
  buildEmailShareHref,
  buildFriendWhatsAppShareHref,
  buildPublicShareMessage,
  buildTelegramShareHref,
  formatDisplayDate,
  shareTicketListing,
} from '../utils/whatsappLinks';
import './ShareTicketModal.css';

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
  const absoluteUrl = buildTicketAbsoluteUrl(ticket);
  const shortUrl = absoluteUrl.replace(/^https?:\/\//, '');

  const handleCopy = async (mode) => {
    const textToCopy =
      mode === 'link' ? absoluteUrl : buildPublicShareMessage(ticket);
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedMode(mode);
      setTimeout(() => {
        setCopiedMode((prev) => (prev === mode ? '' : prev));
      }, 1800);
    } catch {
      setCopiedMode('');
    }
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
              send to friends, family or college groups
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
          </div>

          <div className="stm-route-row">
            {isSwappableRouteMode(ticket.mode) ? (
              <>
                <span>{ticket.from}</span>
                <SharpArrow className="stm-route-arrow" />
                <span>{ticket.to}</span>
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

          <p className="stm-preview-meta">
            {ticket.serviceName} · {formatDisplayDate(ticket.date)}
            {showCount
              ? ` · ${formatTicketCount(pricing.ticketCount, ticket.mode)}`
              : ''}
          </p>
        </div>

        <div className="stm-link-bar">
          <span className="stm-link-text" title={absoluteUrl}>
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
