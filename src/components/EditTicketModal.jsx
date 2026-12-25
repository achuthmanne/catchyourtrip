import { useEffect, useState } from 'react';
import { Pencil, X } from 'lucide-react';
import { updateTicket } from '../data/ticketsStore';
import { hasScheduledTimePassedToday } from '../utils/expiry';
import {
  getDefaultSeatClass,
  getScheduleLabels,
  getSeatClassLabel,
  getUnitLabel,
  showsSeatClass,
  showsTicketCount,
  showsTimeField,
} from '../utils/pricing';
import { isSwappableRouteMode } from '../utils/routeMatcher';
import {
  getTodayIsoDate,
  MAX_TRAIN_TICKETS_PER_ACCOUNT,
  validateListingPolicy,
} from '../utils/trainLimits';
import './EditTicketModal.css';

const QUICK_CLASSES_BY_MODE = {
  train: ['1A', '2A', '3A', '3E', 'SL', 'CC', '2S'],
  bus: ['AC Sleeper', 'Non-AC Sleeper', 'Volvo', 'AC Seater', 'Semi-Sleeper'],
  cab: ['Front Seat', 'Back Window', 'Back Seat', 'Shared Cab', 'Full Cab'],
  movie: ['Classic', 'Prime', 'Recliner', 'IMAX', '4DX'],
  event: ['General', 'VIP Pass', 'Fan Pit', 'Delegate Pass', 'Student Pass'],
  hotel: ['Standard Room', 'Deluxe Room', 'Suite', 'Private Villa', 'Homestay / Camp'],
  voucher: [
    'Brand Gift Card',
    'Movie / Dining',
    'Game Redeem Code',
    'Travel / Lounge',
    'Discount Coupon',
  ],
};

function isPhoneVerifiedForEdit(phone, originalTicket, currentUser) {
  const cleanPhone = String(phone || '').trim();
  if (!cleanPhone) return false;
  if (
    originalTicket?.whatsappVerified === true &&
    cleanPhone === String(originalTicket?.phone || '').trim()
  ) {
    return true;
  }
  if (
    Array.isArray(currentUser?.verifiedPhones) &&
    currentUser.verifiedPhones.includes(cleanPhone)
  ) {
    return true;
  }
  const cleanUserPhone = String(currentUser?.phone || '').trim();
  return (
    Boolean(currentUser?.whatsappVerified) &&
    Boolean(cleanUserPhone) &&
    cleanPhone === cleanUserPhone
  );
}

function createDraftFromTicket(ticket) {
  return {
    serviceName: ticket?.serviceName || '',
    date: ticket?.date || '',
    departureTime: ticket?.departureTime || '',
    price: ticket?.price ? String(ticket.price) : '',
    originalPrice: ticket?.originalPrice ? String(ticket.originalPrice) : '',
    ticketCount: Number(ticket?.ticketCount) || 1,
    seatClass: ticket?.seatClass || getDefaultSeatClass(ticket?.mode),
    seatPreference: ticket?.seatPreference || 'any',
    boardingPoint: ticket?.boardingPoint || '',
    droppingPoint: ticket?.droppingPoint || '',
    status: ticket?.status || 'Confirmed',
    phone: ticket?.phone || '',
    notes: ticket?.notes || '',
  };
}

function EditTicketModal({
  ticket,
  existingTickets = [],
  currentUser,
  onClose,
  onSaved,
}) {
  const [draft, setDraft] = useState(() => createDraftFromTicket(ticket));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const handleEsc = (event) => {
      if (event.key === 'Escape' && !saving) {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [saving, onClose]);

  const mode = ticket.mode;
  const todayIso = getTodayIsoDate();
  const scheduleLabels = getScheduleLabels(mode);
  const showQty = showsTicketCount(mode);
  const showTime = showsTimeField(mode);
  const showClass = showsSeatClass(mode);
  const quickClasses = QUICK_CLASSES_BY_MODE[mode] || [];
  const maxTicketLimit = mode === 'train' ? MAX_TRAIN_TICKETS_PER_ACCOUNT : 20;
  const phoneChanged =
    draft.phone.trim() !== String(ticket.phone || '').trim();
  const willKeepVerified = isPhoneVerifiedForEdit(
    draft.phone,
    ticket,
    currentUser,
  );

  const handleFieldChange = (field, value) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
    if (error) setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    const cleanServiceName =
      mode === 'train' ? ticket.serviceName : draft.serviceName.trim();
    if (mode !== 'train' && !cleanServiceName) {
      setError('please enter a title or operator name');
      return;
    }

    if (!draft.date) {
      setError(`select your ${scheduleLabels.dateLabel}`);
      return;
    }
    if (draft.date < todayIso) {
      setError(`${scheduleLabels.dateLabel} cannot be in the past`);
      return;
    }
    if (
      hasScheduledTimePassedToday({
        mode,
        date: draft.date,
        departureTime: draft.departureTime,
      })
    ) {
      setError(`${scheduleLabels.timeLabel} has already passed for today`);
      return;
    }

    const numericPrice = Number(draft.price);
    if (!draft.price.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      setError(
        showQty
          ? `please enter selling price per ${getUnitLabel(mode)}`
          : 'please enter selling price',
      );
      return;
    }

    const cleanOriginalPrice = draft.originalPrice.trim();
    if (cleanOriginalPrice) {
      const numericOrig = Number(cleanOriginalPrice);
      if (!Number.isFinite(numericOrig) || numericOrig <= 0) {
        setError('original price must be greater than 0');
        return;
      }
      if (numericPrice > numericOrig) {
        setError('selling price cannot be greater than original price');
        return;
      }
    }

    const cleanCount = showQty ? Number(draft.ticketCount) : 1;
    if (
      showQty &&
      (!Number.isInteger(cleanCount) || cleanCount < 1 || cleanCount > maxTicketLimit)
    ) {
      setError(
        mode === 'train'
          ? 'max 3 train tickets allowed per account'
          : `number of ${getUnitLabel(mode)}s must be between 1 and 20`,
      );
      return;
    }

    const cleanPhone = draft.phone.trim();
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setError('enter a valid 10-digit whatsapp number');
      return;
    }

    const resolvedSeatClass = showClass
      ? draft.seatClass.trim() || getDefaultSeatClass(mode)
      : getDefaultSeatClass(mode);

    if (ticket.availability !== 'sold') {
      const policy = validateListingPolicy({
        candidate: {
          mode,
          trainNumber: ticket.trainNumber,
          serviceName: cleanServiceName,
          from: ticket.from,
          to: ticket.to,
          date: draft.date,
          departureTime: draft.departureTime.trim(),
          seatClass: resolvedSeatClass,
          ticketCount: cleanCount,
        },
        existingTickets,
        excludeTicketId: ticket.id,
      });
      if (!policy.ok) {
        setError(policy.error);
        return;
      }
    }

    setSaving(true);
    setError('');

    try {
      const result = await updateTicket(ticket.id, {
        serviceName: cleanServiceName,
        date: draft.date,
        departureTime: draft.departureTime.trim(),
        price: draft.price.trim(),
        originalPrice: cleanOriginalPrice,
        ticketCount: cleanCount,
        seatClass: resolvedSeatClass,
        seatPreference: draft.seatPreference,
        boardingPoint: draft.boardingPoint.trim(),
        droppingPoint: draft.droppingPoint.trim(),
        status: draft.status,
        phone: cleanPhone,
        whatsappVerified: willKeepVerified,
        notes: draft.notes.trim(),
      });

      if (!result.ok) {
        setError(result.error || 'could not update ticket — please try again.');
        return;
      }

      onSaved?.(result.ticket);
      onClose?.();
    } catch {
      setError('could not update ticket — please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="etm-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="etm-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose?.();
        }
      }}
    >
      <div className="etm-card">
        <div className="etm-head">
          <div className="etm-head-left">
            <h2 id="etm-title" className="etm-title">
              edit <span className="etm-accent">{mode}</span> listing
            </h2>
            <p className="etm-route-summary">
              {isSwappableRouteMode(mode)
                ? `${ticket.from} → ${ticket.to}`
                : `${ticket.from} · ${ticket.to}`}
            </p>
          </div>
          <button
            type="button"
            className="etm-x-btn"
            aria-label="Close edit modal"
            disabled={saving}
            onClick={onClose}
          >
            <X size={16} strokeWidth={2.2} />
          </button>
        </div>

        <form className="etm-form" onSubmit={handleSubmit}>
          {mode === 'train' ? (
            <div className="etm-readonly-pill">
              <span className="etm-readonly-label">train</span>
              <span className="etm-readonly-value">{ticket.serviceName}</span>
            </div>
          ) : (
            <label className="etm-field">
              <span className="etm-label">service / title</span>
              <input
                type="text"
                className="etm-input"
                value={draft.serviceName}
                onChange={(e) => handleFieldChange('serviceName', e.target.value)}
                required
              />
            </label>
          )}

          <div className={`etm-grid ${showTime ? 'is-two' : ''}`}>
            <label className="etm-field">
              <span className="etm-label">{scheduleLabels.dateLabel}</span>
              <input
                type="date"
                className="etm-input"
                min={todayIso}
                value={draft.date}
                onChange={(e) => handleFieldChange('date', e.target.value)}
                required
              />
            </label>

            {showTime ? (
              <label className="etm-field">
                <span className="etm-label">{scheduleLabels.timeLabel}</span>
                <input
                  type="time"
                  className="etm-input"
                  value={draft.departureTime}
                  onChange={(e) => handleFieldChange('departureTime', e.target.value)}
                />
              </label>
            ) : null}
          </div>

          <div className="etm-grid is-two">
            <label className="etm-field">
              <span className="etm-label">
                selling price (₹){showQty ? ` / ${getUnitLabel(mode)}` : ''}
              </span>
              <input
                type="number"
                min="1"
                step="1"
                className="etm-input"
                value={draft.price}
                onChange={(e) => handleFieldChange('price', e.target.value)}
                required
              />
            </label>

            <label className="etm-field">
              <span className="etm-label">original price (₹)</span>
              <input
                type="number"
                min="1"
                step="1"
                className="etm-input"
                placeholder="optional"
                value={draft.originalPrice}
                onChange={(e) => handleFieldChange('originalPrice', e.target.value)}
              />
            </label>
          </div>

          {showQty || mode === 'train' || mode === 'bus' || mode === 'cab' ? (
            <div className="etm-grid is-two">
              {showQty ? (
                <label className="etm-field">
                  <span className="etm-label">
                    {getUnitLabel(mode)}s available
                  </span>
                  <input
                    type="number"
                    min="1"
                    max={maxTicketLimit}
                    step="1"
                    className="etm-input"
                    value={draft.ticketCount}
                    onChange={(e) => handleFieldChange('ticketCount', e.target.value)}
                    required
                  />
                </label>
              ) : null}

              {mode === 'train' ? (
                <label className="etm-field">
                  <span className="etm-label">ticket status</span>
                  <select
                    className="etm-input"
                    value={draft.status}
                    onChange={(e) => handleFieldChange('status', e.target.value)}
                  >
                    <option value="Confirmed">Confirmed</option>
                    <option value="RAC">RAC</option>
                  </select>
                </label>
              ) : null}

              {mode === 'bus' || mode === 'cab' ? (
                <label className="etm-field">
                  <span className="etm-label">seat preference</span>
                  <select
                    className="etm-input"
                    value={draft.seatPreference}
                    onChange={(e) =>
                      handleFieldChange('seatPreference', e.target.value)
                    }
                  >
                    <option value="any">anyone</option>
                    <option value="female">female only</option>
                    <option value="male">male only</option>
                  </select>
                </label>
              ) : null}
            </div>
          ) : null}

          {showClass ? (
            <div className="etm-field">
              <span className="etm-label">{getSeatClassLabel(mode)}</span>
              <input
                type="text"
                className="etm-input"
                value={draft.seatClass}
                onChange={(e) => handleFieldChange('seatClass', e.target.value)}
              />
              {quickClasses.length > 0 ? (
                <div className="etm-chips">
                  {quickClasses.map((option) => (
                    <button
                      key={option}
                      type="button"
                      className={`etm-chip ${
                        draft.seatClass.trim() === option ? 'is-active' : ''
                      }`}
                      onClick={() => handleFieldChange('seatClass', option)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {mode === 'bus' ? (
            <div className="etm-grid is-two">
              <label className="etm-field">
                <span className="etm-label">boarding point</span>
                <input
                  type="text"
                  className="etm-input"
                  placeholder="optional"
                  value={draft.boardingPoint}
                  onChange={(e) =>
                    handleFieldChange('boardingPoint', e.target.value)
                  }
                />
              </label>

              <label className="etm-field">
                <span className="etm-label">dropping point</span>
                <input
                  type="text"
                  className="etm-input"
                  placeholder="optional"
                  value={draft.droppingPoint}
                  onChange={(e) =>
                    handleFieldChange('droppingPoint', e.target.value)
                  }
                />
              </label>
            </div>
          ) : null}

          <label className="etm-field">
            <span className="etm-label">whatsapp number (+91)</span>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              className="etm-input"
              value={draft.phone}
              onChange={(e) =>
                handleFieldChange(
                  'phone',
                  e.target.value.replace(/\D/g, '').slice(0, 10),
                )
              }
              required
            />
            {phoneChanged && !willKeepVerified ? (
              <span className="etm-helper">
                new unverified number — you can verify it right after saving in My Tickets.
              </span>
            ) : null}
          </label>

          <label className="etm-field">
            <span className="etm-label">notes (optional)</span>
            <textarea
              rows={2}
              className="etm-input etm-textarea"
              placeholder="any extra details for seekers"
              value={draft.notes}
              onChange={(e) => handleFieldChange('notes', e.target.value)}
            />
          </label>

          {error ? <p className="etm-error">{error}</p> : null}

          <div className="etm-actions">
            <button
              type="button"
              className="etm-cancel-btn"
              disabled={saving}
              onClick={onClose}
            >
              cancel
            </button>
            <button
              type="submit"
              className="etm-save-btn"
              disabled={saving}
            >
              <Pencil size={14} strokeWidth={2.2} />
              <span>{saving ? 'saving...' : 'save changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditTicketModal;
