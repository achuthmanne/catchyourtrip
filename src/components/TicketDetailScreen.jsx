import { useEffect, useState } from 'react';
import { Share2 } from 'lucide-react';
import AppNavbar from './AppNavbar';
import SharpArrow from './SharpArrow';
import VerifiedSellerBadge from './VerifiedSellerBadge';
import DiscountBadge from './DiscountBadge';
import ShareTicketModal from './ShareTicketModal';
import SeekerSafetyModal from './SeekerSafetyModal';
import { loadPublicTicketById } from '../data/ticketsStore';
import {
  formatTicketCount,
  getFareLabel,
  getFarePerSuffix,
  getScheduleLabels,
  getSeatClassLabel,
  getTicketPricing,
  getUnitLabel,
  showsSeatClass,
  showsTicketCount,
  showsTimeField,
} from '../utils/pricing';
import {
  getRouteCardLabels,
  isSwappableRouteMode,
} from '../utils/routeMatcher';
import { formatDisplayTime } from '../utils/timeFormat';
import {
  buildSeekerWhatsAppHref,
  formatDisplayDate,
  formatSeatPrefBadge,
  getSeatPrefFieldLabel,
} from '../utils/whatsappLinks';
import { buildTicketAbsoluteUrl } from '../utils/ticketSlug';
import { applyDocumentSeo } from '../utils/router';
import './TicketSeekerScreen.css';
import './TicketDetailScreen.css';

function TicketDetailScreen({
  ticketId,
  currentUser,
  onSignOut,
  onSwitchPath,
  onBackHome,
  onBrowseMode,
}) {
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);
  const [safetyOpen, setSafetyOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadPublicTicketById(ticketId)
      .then((found) => {
        if (!cancelled) {
          setTicket(found);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [ticketId]);

  useEffect(() => {
    if (!ticket) return;
    const unit = getUnitLabel(ticket.mode);
    const hasQty = showsTicketCount(ticket.mode);
    const fareSuffix = getFarePerSuffix(ticket.mode);
    const pricing = getTicketPricing(ticket);
    const dateStr = formatDisplayDate(ticket.date);
    const pricePart = pricing.sellingPrice
      ? ` — ₹${pricing.sellingPrice}${fareSuffix ? `/${unit}` : ''}`
      : '';

    const placeTitle = isSwappableRouteMode(ticket.mode)
      ? `${ticket.from} to ${ticket.to}`
      : ticket.mode === 'voucher'
        ? `${ticket.from} · ${ticket.to}`
        : `${ticket.to}, ${ticket.from}`;
    const placeDesc = isSwappableRouteMode(ticket.mode)
      ? `from ${ticket.from} to ${ticket.to}`
      : `at ${ticket.to}, ${ticket.from}`;

    applyDocumentSeo({
      title: `${ticket.serviceName} · ${placeTitle} (${dateStr})${pricePart} | catch your ticket`,
      description: `${
        hasQty
          ? `${formatTicketCount(pricing.ticketCount, ticket.mode)} available`
          : 'Available'
      } (${ticket.mode}) ${placeDesc} on ${dateStr}. Message seller directly on WhatsApp via catch your ticket.`,
      canonical: buildTicketAbsoluteUrl(ticket),
      robots: 'index, follow',
    });
  }, [ticket]);

  const pricing = ticket ? getTicketPricing(ticket) : null;
  const unitLabel = ticket ? getUnitLabel(ticket.mode) : 'ticket';
  const showSeatClass = ticket ? showsSeatClass(ticket.mode) : true;
  const showCount = ticket ? showsTicketCount(ticket.mode) : true;
  const showTime = ticket ? showsTimeField(ticket.mode) : true;
  const fareLabel = ticket ? getFareLabel(ticket.mode) : 'fare (per ticket)';
  const fareSuffix = ticket ? getFarePerSuffix(ticket.mode) : '/ ticket';
  const seatPref = ticket ? formatSeatPrefBadge(ticket.seatPreference, ticket.mode) : '';
  const seatPrefLabel = ticket ? getSeatPrefFieldLabel(ticket.mode) : 'seat allowed for';
  const routeLabels = ticket ? getRouteCardLabels(ticket.mode) : { from: 'from', to: 'to' };

  return (
    <div className="seeker-screen">
      <AppNavbar
        variant="seeker"
        currentUser={currentUser}
        onSwitchPath={onSwitchPath}
        onSignOut={onSignOut}
        onBackHome={onBackHome}
      />

      <main className="seeker-main ticket-detail-main">
        <div className="ticket-detail-topbar">
          <button
            type="button"
            className="ticket-detail-back"
            onClick={() => onBrowseMode?.(ticket?.mode || 'train')}
          >
            <SharpArrow direction="left" className="ticket-detail-back-arrow" />
            <span>
              {ticket?.mode
                ? `browse all ${ticket.mode} listings`
                : 'browse all listings'}
            </span>
          </button>

          {ticket ? (
            <button
              type="button"
              className="ticket-detail-share-btn"
              onClick={() => setShareOpen(true)}
            >
              <Share2 size={14} />
              <span>share ticket</span>
            </button>
          ) : null}
        </div>

        {loading ? (
          <div className="seeker-empty-card">
            <p className="seeker-empty-text">loading ticket details...</p>
          </div>
        ) : !ticket ? (
          <div className="seeker-empty-card">
            <h1 className="seeker-empty-title">
              this listing is no longer available
            </h1>
            <p className="seeker-empty-text">
              it may have been sold, hidden, or its journey date has passed.
            </p>
            <div className="seeker-empty-actions">
              <button
                type="button"
                className="seeker-outline-btn"
                onClick={() => onBrowseMode?.('train')}
              >
                browse live listings
              </button>
            </div>
          </div>
        ) : (
          <div className="ticket-detail-card-wrap">
            <article className="seeker-ticket-card">
              <div
                className={`seeker-ticket-body ${
                  isSwappableRouteMode(ticket.mode) ? '' : 'is-no-route'
                }`}
              >
                <div className="seeker-card-top">
                  <div className="seeker-card-pills">
                    <span className="st-mode-pill">{ticket.mode}</span>
                    {pricing.hasDiscount ? (
                      <DiscountBadge
                        savings={pricing.savings}
                        discountPercent={pricing.discountPercent}
                      />
                    ) : null}
                  </div>
                  {ticket.availability === 'on hold' ? (
                    <span className="st-hold-pill">on hold</span>
                  ) : (
                    <span className="st-avail-pill">available</span>
                  )}
                </div>

                <h1 className="st-service-name">{ticket.serviceName}</h1>

                {isSwappableRouteMode(ticket.mode) ? (
                  <div className="st-route-box">
                    <div className="st-city">
                      <span className="st-label">{routeLabels.from}</span>
                      <strong className="st-city-name">{ticket.from}</strong>
                      {ticket.boardingPoint ? (
                        <span className="st-city-point">
                          boarding · {ticket.boardingPoint}
                        </span>
                      ) : null}
                    </div>
                    <span className="st-arrow" aria-hidden="true">
                      <SharpArrow className="st-arrow-icon" />
                    </span>
                    <div className="st-city st-city-right">
                      <span className="st-label">{routeLabels.to}</span>
                      <strong className="st-city-name">{ticket.to}</strong>
                      {ticket.droppingPoint ? (
                        <span className="st-city-point">
                          dropping · {ticket.droppingPoint}
                        </span>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                <div className="st-details-grid">
                  {!isSwappableRouteMode(ticket.mode) ? (
                    <>
                      <div>
                        <span className="st-label">{routeLabels.from}</span>
                        <p className="st-val">{ticket.from}</p>
                      </div>
                      <div>
                        <span className="st-label">{routeLabels.to}</span>
                        <p className="st-val">{ticket.to}</p>
                      </div>
                    </>
                  ) : null}
                  <div>
                    <span className="st-label">
                      {getScheduleLabels(ticket.mode).dateLabel}
                    </span>
                    <p className="st-val">{formatDisplayDate(ticket.date)}</p>
                  </div>
                  {showTime ? (
                    <div>
                      <span className="st-label">
                        {getScheduleLabels(ticket.mode).timeLabel}
                      </span>
                      <p className="st-val">
                        {formatDisplayTime(ticket.departureTime)}
                      </p>
                    </div>
                  ) : null}
                  {ticket.mode === 'train' ? (
                    <div>
                      <span className="st-label">ticket status</span>
                      <p className="st-val">{ticket.status}</p>
                    </div>
                  ) : null}
                  {showCount ? (
                    <div>
                      <span className="st-label">{unitLabel}s available</span>
                      <p className="st-val">
                        {formatTicketCount(pricing.ticketCount, ticket.mode)}
                      </p>
                    </div>
                  ) : null}
                  {!showSeatClass ? (
                    <>
                      <div>
                        <span className="st-label">{fareLabel}</span>
                        {pricing.sellingPrice ? (
                          <div className="st-fare-block">
                            <p className="st-val st-fare">
                              <span className="st-selling-price">
                                ₹{pricing.sellingPrice}
                              </span>
                              {pricing.hasDiscount ? (
                                <span className="st-original-strike">
                                  ₹{pricing.originalPrice}
                                </span>
                              ) : null}
                              {fareSuffix ? (
                                <span className="st-per-ticket">{fareSuffix}</span>
                              ) : null}
                            </p>
                          </div>
                        ) : (
                          <p className="st-val st-fare">—</p>
                        )}
                      </div>
                      {seatPref ? (
                        <div className="st-detail-full">
                          <span className="st-label">{seatPrefLabel}</span>
                          <p className="st-val">{seatPref}</p>
                        </div>
                      ) : null}
                    </>
                  ) : (
                    <>
                      <div>
                        <span className="st-label">
                          {getSeatClassLabel(ticket.mode)}
                        </span>
                        <p className="st-val">{ticket.seatClass}</p>
                      </div>
                      {seatPref ? (
                        <div>
                          <span className="st-label">{seatPrefLabel}</span>
                          <p className="st-val">{seatPref}</p>
                        </div>
                      ) : null}
                      <div
                        className={
                          ticket.mode === 'train' ||
                          seatPref ||
                          !showCount ||
                          !showTime
                            ? undefined
                            : 'st-detail-full'
                        }
                      >
                        <span className="st-label">{fareLabel}</span>
                        {pricing.sellingPrice ? (
                          <div className="st-fare-block">
                            <p className="st-val st-fare">
                              <span className="st-selling-price">
                                ₹{pricing.sellingPrice}
                              </span>
                              {pricing.hasDiscount ? (
                                <span className="st-original-strike">
                                  ₹{pricing.originalPrice}
                                </span>
                              ) : null}
                              {fareSuffix ? (
                                <span className="st-per-ticket">{fareSuffix}</span>
                              ) : null}
                            </p>
                          </div>
                        ) : (
                          <p className="st-val st-fare">—</p>
                        )}
                      </div>
                    </>
                  )}
                </div>

                {ticket.notes ? <p className="st-notes">{ticket.notes}</p> : null}
              </div>

              <div className="st-tear-row" aria-hidden="true">
                <span className="st-notch st-notch-left" />
                <span className="st-dash" />
                <span className="st-notch st-notch-right" />
              </div>

              <div className="st-stub">
                <div className="st-host-meta">
                  <span className="st-phone-text">
                    hosted by {ticket.hostName || 'Verified Traveler'}
                  </span>
                  {ticket.whatsappVerified === true ? (
                    <VerifiedSellerBadge variant="stamp" />
                  ) : null}
                </div>

                <div className="st-stub-actions">
                  <a
                    href={buildSeekerWhatsAppHref(ticket)}
                    target="_blank"
                    rel="noreferrer"
                    className="st-wa-cta"
                    onClick={(event) => {
                      event.preventDefault();
                      setSafetyOpen(true);
                    }}
                  >
                    <span>message on whatsapp</span>
                    <span className="st-wa-circle" aria-hidden="true">
                      <SharpArrow className="st-wa-arrow st-wa-arrow-primary" />
                      <SharpArrow className="st-wa-arrow st-wa-arrow-secondary" />
                    </span>
                  </a>
                </div>
              </div>
            </article>
          </div>
        )}
      </main>

      <ShareTicketModal
        key={shareOpen && ticket ? ticket.id : 'detail-share-closed'}
        ticket={shareOpen ? ticket : null}
        onClose={() => setShareOpen(false)}
      />

      <SeekerSafetyModal
        ticket={safetyOpen ? ticket : null}
        onClose={() => setSafetyOpen(false)}
      />
    </div>
  );
}

export default TicketDetailScreen;
