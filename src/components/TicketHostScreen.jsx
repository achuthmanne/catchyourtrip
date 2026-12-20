import { useEffect, useState } from 'react';
import AppNavbar from './AppNavbar';
import SharpArrow from './SharpArrow';
import TravelModeIcon from './TravelModeIcon';
import {
  fetchTrainRouteStops,
  findTrainByNumber,
  searchStations,
  searchTrains,
} from '../utils/railwayLookup';
import {
  addTicket,
  deleteTicket,
  loadHostTickets,
  updateTicketAvailability,
} from '../data/ticketsStore';
import './TicketHostScreen.css';

const MODE_LABELS = {
  train: {
    serviceLabel: 'train name',
    servicePlaceholder: 'auto-filled from train number',
    fromPlaceholder: 'search station (e.g. PGW, Jalandhar)',
    toPlaceholder: 'search station (e.g. TATA, Asansol)',
    classPlaceholder: 'e.g. 3A · Side Lower',
    quickClasses: ['1A', '2A', '3A', '3E', 'SL', 'CC', '2S'],
  },
  bus: {
    serviceLabel: 'bus operator & coach',
    servicePlaceholder: 'e.g. ZingBus Volvo AC Sleeper',
    fromPlaceholder: 'e.g. Chandigarh ISBT',
    toPlaceholder: 'e.g. Manali',
    classPlaceholder: 'e.g. Lower Sleeper (Single)',
    quickClasses: ['AC Sleeper', 'Volvo', 'Semi-Sleeper', 'Seater'],
  },
  flight: {
    serviceLabel: 'airline & flight number',
    servicePlaceholder: 'e.g. IndiGo 6E-2142',
    fromPlaceholder: 'e.g. Delhi (DEL)',
    toPlaceholder: 'e.g. Bengaluru (BLR)',
    classPlaceholder: 'e.g. Economy · Window 14A',
    quickClasses: ['Economy', 'Premium Economy', 'Business'],
  },
};

function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(dateStr) {
  if (!dateStr) return '—';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function buildWhatsAppShareText(ticket) {
  const modeTitle = ticket.mode.toUpperCase();
  const timingLine =
    ticket.departureTime || ticket.arrivalTime
      ? `Timing: ${ticket.departureTime || '—'} → ${ticket.arrivalTime || '—'}`
      : null;
  const priceLine = ticket.price
    ? `Fare: ₹${ticket.price} (${ticket.isNegotiable ? 'Negotiable' : 'Fixed'})`
    : 'Fare: Negotiable';

  return [
    `${modeTitle} TICKET AVAILABLE`,
    ticket.serviceName ? `Service: ${ticket.serviceName}` : null,
    `From: ${ticket.from}`,
    `To: ${ticket.to}`,
    `Date: ${formatDisplayDate(ticket.date)}`,
    timingLine,
    ticket.seatClass ? `Class / Seat: ${ticket.seatClass}` : null,
    `Status: ${ticket.status}`,
    priceLine,
    ticket.notes ? `Notes: ${ticket.notes}` : null,
    ticket.phone ? `WhatsApp: +91 ${ticket.phone}` : null,
    '',
    'Shared via catch your trip',
  ]
    .filter(Boolean)
    .join('\n');
}

function createInitialForm(currentUser) {
  return {
    mode: 'train',
    trainNumber: '',
    serviceName: '',
    from: '',
    to: '',
    date: '',
    departureTime: '',
    arrivalTime: '',
    seatClass: '',
    status: 'Confirmed',
    price: '',
    isNegotiable: false,
    phone: currentUser?.phone || '',
    notes: '',
  };
}

function TicketHostScreen({ currentUser, onSignOut, onSwitchPath, onBackHome }) {
  const [activeTab, setActiveTab] = useState('host');
  const [viewStep, setViewStep] = useState('form');
  const [form, setForm] = useState(() => createInitialForm(currentUser));
  const [trainSuggestions, setTrainSuggestions] = useState([]);
  const [fromSuggestions, setFromSuggestions] = useState([]);
  const [toSuggestions, setToSuggestions] = useState([]);
  const [formError, setFormError] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [publishedTicket, setPublishedTicket] = useState(null);
  const [copiedId, setCopiedId] = useState('');
  const [tickets, setTickets] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(Boolean(currentUser?.id));

  const todayIso = getTodayIsoDate();
  const modeMeta = MODE_LABELS[form.mode];

  useEffect(() => {
    let cancelled = false;
    if (!currentUser?.id) return undefined;

    loadHostTickets(currentUser.id)
      .then((rows) => {
        if (!cancelled) setTickets(rows);
      })
      .finally(() => {
        if (!cancelled) setLoadingTickets(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentUser?.id]);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (formError) setFormError('');
  };

  const applyTrainMatch = (train) => {
    const fromLabel = train.fromCode
      ? `${train.fromName} (${train.fromCode})`
      : train.fromName;
    const toLabel = train.toCode
      ? `${train.toName} (${train.toCode})`
      : train.toName;

    setTrainSuggestions([]);
    setFromSuggestions([]);
    setToSuggestions([]);
    setForm((prev) => ({
      ...prev,
      trainNumber: train.number,
      serviceName: `${train.number} – ${train.name}`,
      from: fromLabel,
      to: toLabel,
      notes: train.via ? `Via ${train.via}` : prev.notes,
    }));
  };

  const handleTrainNumberChange = async (value) => {
    const cleanInput = value.trim();
    const digitsOnly = cleanInput.replace(/\D/g, '').slice(0, 5);

    setForm((prev) => ({
      ...prev,
      trainNumber: /^\d+$/.test(cleanInput) ? digitsOnly : cleanInput,
    }));
    if (formError) setFormError('');

    if (digitsOnly.length === 5 && /^\d+$/.test(cleanInput)) {
      const exact = await findTrainByNumber(digitsOnly);
      if (exact) {
        applyTrainMatch(exact);
        return;
      }

      const liveInfo = await fetchTrainRouteStops(digitsOnly);
      if (liveInfo && liveInfo.stops.length > 0) {
        const firstStop = liveInfo.stops[0];
        const lastStop = liveInfo.stops[liveInfo.stops.length - 1];
        applyTrainMatch({
          number: digitsOnly,
          name: liveInfo.trainName || `Train ${digitsOnly}`,
          fromCode: firstStop?.code || '',
          fromName: firstStop?.name || '',
          toCode: lastStop?.code || '',
          toName: lastStop?.name || '',
          via: '',
        });
        return;
      }
    }

    if (cleanInput.length >= 2) {
      const matches = await searchTrains(cleanInput, 6);
      setTrainSuggestions(matches);
    } else {
      setTrainSuggestions([]);
    }
  };

  const handleStationInput = async (field, value) => {
    updateField(field, value);
    if (form.mode !== 'train') return;

    if (value.trim().length >= 2) {
      const matches = await searchStations(value, 6);
      if (field === 'from') {
        setFromSuggestions(matches);
      } else {
        setToSuggestions(matches);
      }
    } else if (field === 'from') {
      setFromSuggestions([]);
    } else {
      setToSuggestions([]);
    }
  };

  const handleSwapRoute = () => {
    setForm((prev) => ({
      ...prev,
      from: prev.to,
      to: prev.from,
    }));
    setFromSuggestions([]);
    setToSuggestions([]);
  };

  const handlePreview = (event) => {
    event.preventDefault();

    if (form.mode === 'train' && !form.serviceName.trim() && !form.trainNumber.trim()) {
      setFormError('enter a train number or train name');
      return;
    }
    if (form.mode !== 'train' && !form.serviceName.trim()) {
      setFormError(`enter your ${modeMeta.serviceLabel}`);
      return;
    }
    if (!form.from.trim() || !form.to.trim()) {
      setFormError('enter both origin and destination');
      return;
    }
    if (!form.date) {
      setFormError('select your journey date');
      return;
    }
    if (form.date < todayIso) {
      setFormError('journey date cannot be in the past');
      return;
    }
    if (!form.price.trim() || Number(form.price) <= 0) {
      setFormError('please enter ticket fare');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(form.phone.trim())) {
      setFormError('enter a valid 10-digit whatsapp number');
      return;
    }

    setFormError('');
    setViewStep('preview');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmPublish = async () => {
    if (publishing) return;
    setPublishing(true);

    try {
      const cleanTrainNo =
        form.mode === 'train'
          ? (form.trainNumber.match(/\b(\d{5})\b/)?.[1] ||
              form.serviceName.match(/\b(\d{5})\b/)?.[1] ||
              '')
          : '';

      let routeStops = [];
      let liveTrainName = '';
      if (cleanTrainNo) {
        const routeInfo = await fetchTrainRouteStops(cleanTrainNo);
        if (routeInfo) {
          routeStops = routeInfo.stops;
          liveTrainName = routeInfo.trainName;
        }
      }

      const resolvedServiceName =
        form.serviceName.trim() ||
        (cleanTrainNo && liveTrainName
          ? `${cleanTrainNo} – ${liveTrainName}`
          : cleanTrainNo
            ? `Train ${cleanTrainNo}`
            : `${form.mode.toUpperCase()} Ticket`);

      const result = await addTicket({
        hostId: currentUser?.id,
        mode: form.mode,
        trainNumber: cleanTrainNo,
        routeStops,
        serviceName: resolvedServiceName,
        from: form.from.trim(),
        to: form.to.trim(),
        date: form.date,
        departureTime: form.departureTime.trim(),
        arrivalTime: form.arrivalTime.trim(),
        seatClass: form.seatClass.trim() || 'Standard',
        status: form.status.trim() || 'Confirmed',
        price: form.price.trim(),
        isNegotiable: form.isNegotiable,
        originalPriceOnly: false,
        phone: form.phone.trim(),
        hostName: currentUser?.name || 'Verified Traveler',
        notes: form.notes.trim(),
      });

      if (!result.ok) {
        setFormError(result.error);
        setViewStep('form');
        return;
      }

      setTickets((prev) => [result.ticket, ...prev]);
      setPublishedTicket(result.ticket);
      setViewStep('published');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setPublishing(false);
    }
  };

  const handleResetToNew = () => {
    setForm(createInitialForm(currentUser));
    setFormError('');
    setPublishedTicket(null);
    setViewStep('form');
  };

  const handleCopyShare = async (ticket, idKey) => {
    try {
      await navigator.clipboard.writeText(buildWhatsAppShareText(ticket));
      setCopiedId(idKey);
      setTimeout(() => setCopiedId(''), 1800);
    } catch {
      setCopiedId('');
    }
  };

  const handleAvailabilityChange = async (id, availability) => {
    const result = await updateTicketAvailability(id, availability);
    if (result.ok) {
      setTickets((prev) =>
        prev.map((item) => (item.id === id ? result.ticket : item)),
      );
    }
  };

  const handleDeleteTicket = async (id) => {
    const ok = await deleteTicket(id);
    if (ok) {
      setTickets((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const previewData = {
    mode: form.mode,
    serviceName: form.serviceName.trim() || `Train ${form.trainNumber.trim()}`,
    from: form.from.trim(),
    to: form.to.trim(),
    date: form.date,
    departureTime: form.departureTime.trim(),
    arrivalTime: form.arrivalTime.trim(),
    seatClass: form.seatClass.trim() || 'Standard',
    status: form.status.trim() || 'Confirmed',
    price: form.price.trim(),
    isNegotiable: form.isNegotiable,
    phone: form.phone.trim(),
    notes: form.notes.trim(),
  };

  const getAvailableClasses = () => {
    if (form.mode !== 'train') return modeMeta.quickClasses;
    const nameLower = form.serviceName.toLowerCase();
    if (/vande bharat/.test(nameLower)) {
      return /sleeper/.test(nameLower) ? ['1A', '2A', '3A'] : ['CC', 'EC'];
    }
    if (/shatabdi/.test(nameLower)) return ['CC', 'EC'];
    if (/rajdhani/.test(nameLower)) return ['1A', '2A', '3A'];
    return modeMeta.quickClasses;
  };

  const availableClasses = getAvailableClasses();

  return (
    <div className="host-screen">
      <AppNavbar
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          if (tab === 'host' && viewStep === 'published') {
            handleResetToNew();
          }
        }}
        ticketCount={tickets.length}
        currentUser={currentUser}
        onSwitchPath={onSwitchPath}
        onSignOut={onSignOut}
        onBackHome={onBackHome}
      />

      <main className="host-main">
        {activeTab === 'host' && viewStep === 'form' ? (
          <div className="host-flow">
            <div className="host-page-head">
              <h1 className="host-title">
                host your <span className="host-title-accent">spare seat</span>
              </h1>
              <p className="host-subtitle">
                enter your journey details cleanly below to list your ticket.
              </p>
            </div>

            <form className="clean-card host-form-card" onSubmit={handlePreview}>
              <div className="mode-selector" role="tablist" aria-label="Travel mode">
                {(['train', 'bus', 'flight']).map((modeKey) => (
                  <button
                    key={modeKey}
                    type="button"
                    role="tab"
                    aria-selected={form.mode === modeKey}
                    className={`mode-tab ${form.mode === modeKey ? 'is-active' : ''}`}
                    onClick={() => {
                      setTrainSuggestions([]);
                      setFromSuggestions([]);
                      setToSuggestions([]);
                      setForm((prev) => ({
                        ...prev,
                        mode: modeKey,
                        trainNumber: '',
                        serviceName: '',
                      }));
                    }}
                  >
                    <TravelModeIcon mode={modeKey} />
                    <span>{modeKey}</span>
                  </button>
                ))}
              </div>

              {form.mode === 'train' ? (
                <div className="train-lookup-block">
                  <div className="train-lookup-grid">
                    <div className="field-wrap autocomplete-wrap">
                      <label className="field-label" htmlFor="trainNumber">
                        train number or name
                      </label>
                      <input
                        id="trainNumber"
                        type="text"
                        className="field-input"
                        value={form.trainNumber}
                        onChange={(e) => handleTrainNumberChange(e.target.value)}
                        onBlur={() => setTimeout(() => setTrainSuggestions([]), 160)}
                        placeholder="e.g. 13006 or Seemanchal"
                        autoComplete="off"
                      />
                      {trainSuggestions.length > 0 ? (
                        <div className="autocomplete-menu" role="listbox">
                          {trainSuggestions.map((train) => (
                            <button
                              key={train.number}
                              type="button"
                              className="autocomplete-item"
                              onMouseDown={() => applyTrainMatch(train)}
                            >
                              <span className="ac-primary">
                                <strong>{train.number}</strong> — {train.name}
                              </span>
                              <span className="ac-sub ac-sub-route">
                                <span>{train.fromCode || train.fromName}</span>
                                <SharpArrow className="ac-arrow" />
                                <span>{train.toCode || train.toName}</span>
                              </span>
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    <div className="field-wrap">
                      <label className="field-label" htmlFor="serviceName">
                        {modeMeta.serviceLabel}
                      </label>
                      <input
                        id="serviceName"
                        type="text"
                        className="field-input"
                        value={form.serviceName}
                        onChange={(e) => updateField('serviceName', e.target.value)}
                        placeholder={modeMeta.servicePlaceholder}
                      />
                    </div>
                  </div>

                  <p className="train-edit-note">
                    if train name or route looks outdated, feel free to edit it manually.
                  </p>
                </div>
              ) : (
                <div className="field-wrap single-service-field">
                  <label className="field-label" htmlFor="serviceName">
                    {modeMeta.serviceLabel}
                  </label>
                  <input
                    id="serviceName"
                    type="text"
                    className="field-input"
                    value={form.serviceName}
                    onChange={(e) => updateField('serviceName', e.target.value)}
                    placeholder={modeMeta.servicePlaceholder}
                  />
                </div>
              )}

              <div className="route-grid">
                <div className="field-wrap autocomplete-wrap">
                  <label className="field-label" htmlFor="fromInput">
                    from
                  </label>
                  <input
                    id="fromInput"
                    type="text"
                    className="field-input"
                    value={form.from}
                    onChange={(e) => handleStationInput('from', e.target.value)}
                    onBlur={() => setTimeout(() => setFromSuggestions([]), 160)}
                    placeholder={modeMeta.fromPlaceholder}
                    autoComplete="off"
                  />
                  {fromSuggestions.length > 0 ? (
                    <div className="autocomplete-menu" role="listbox">
                      {fromSuggestions.map((st) => (
                        <button
                          key={st.code}
                          type="button"
                          className="autocomplete-item"
                          onMouseDown={() => {
                            updateField('from', st.label);
                            setFromSuggestions([]);
                          }}
                        >
                          <span className="ac-primary">{st.name}</span>
                          <span className="ac-sub">{st.code}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>

                <button
                  type="button"
                  className="swap-btn"
                  onClick={handleSwapRoute}
                  aria-label="Swap origin and destination"
                  title="Swap route"
                >
                  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path
                      d="M4 7H15.5M12.5 4L15.75 7L12.5 10"
                      stroke="currentColor"
                      strokeWidth="1.65"
                      strokeLinecap="square"
                      strokeLinejoin="miter"
                    />
                    <path
                      d="M16 13H4.5M7.5 10L4.25 13L7.5 16"
                      stroke="currentColor"
                      strokeWidth="1.65"
                      strokeLinecap="square"
                      strokeLinejoin="miter"
                    />
                  </svg>
                </button>

                <div className="field-wrap autocomplete-wrap">
                  <label className="field-label" htmlFor="toInput">
                    to
                  </label>
                  <input
                    id="toInput"
                    type="text"
                    className="field-input"
                    value={form.to}
                    onChange={(e) => handleStationInput('to', e.target.value)}
                    onBlur={() => setTimeout(() => setToSuggestions([]), 160)}
                    placeholder={modeMeta.toPlaceholder}
                    autoComplete="off"
                  />
                  {toSuggestions.length > 0 ? (
                    <div className="autocomplete-menu" role="listbox">
                      {toSuggestions.map((st) => (
                        <button
                          key={st.code}
                          type="button"
                          className="autocomplete-item"
                          onMouseDown={() => {
                            updateField('to', st.label);
                            setToSuggestions([]);
                          }}
                        >
                          <span className="ac-primary">{st.name}</span>
                          <span className="ac-sub">{st.code}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="two-col-grid">
                <div className="field-wrap">
                  <label className="field-label" htmlFor="departureTime">
                    departure time
                  </label>
                  <input
                    id="departureTime"
                    type="time"
                    className="field-input"
                    value={form.departureTime}
                    onChange={(e) => updateField('departureTime', e.target.value)}
                  />
                </div>

                <div className="field-wrap">
                  <label className="field-label" htmlFor="arrivalTime">
                    arrival time
                  </label>
                  <input
                    id="arrivalTime"
                    type="time"
                    className="field-input"
                    value={form.arrivalTime}
                    onChange={(e) => updateField('arrivalTime', e.target.value)}
                  />
                </div>
              </div>

              <div className="two-col-grid">
                <div className="field-wrap">
                  <label className="field-label" htmlFor="journeyDate">
                    journey date
                  </label>
                  <input
                    id="journeyDate"
                    type="date"
                    min={todayIso}
                    className="field-input"
                    value={form.date}
                    onChange={(e) => updateField('date', e.target.value)}
                  />
                </div>

                <div className="field-wrap">
                  <label className="field-label" htmlFor="ticketFare">
                    fare (₹)
                  </label>
                  <input
                    id="ticketFare"
                    type="number"
                    min="1"
                    className="field-input"
                    value={form.price}
                    onChange={(e) => updateField('price', e.target.value)}
                    placeholder="e.g. 1200"
                  />
                </div>
              </div>

              <div className="two-col-grid">
                <div className="field-wrap">
                  <span className="field-label">fare type</span>
                  <div className="fare-type-grid" role="group" aria-label="Fare type">
                    <button
                      type="button"
                      className={`fare-type-btn ${!form.isNegotiable ? 'is-active' : ''}`}
                      onClick={() => updateField('isNegotiable', false)}
                    >
                      fixed price
                    </button>
                    <button
                      type="button"
                      className={`fare-type-btn ${form.isNegotiable ? 'is-active' : ''}`}
                      onClick={() => updateField('isNegotiable', true)}
                    >
                      negotiable
                    </button>
                  </div>
                </div>

                <div className="field-wrap">
                  <label className="field-label" htmlFor="ticketStatus">
                    ticket status
                  </label>
                  <input
                    id="ticketStatus"
                    type="text"
                    className="field-input"
                    value={form.status}
                    onChange={(e) => updateField('status', e.target.value)}
                    placeholder="e.g. Confirmed / RAC 67"
                  />
                </div>
              </div>

              <div className="two-col-grid">
                <div className="field-wrap">
                  <label className="field-label" htmlFor="seatClass">
                    class & seat
                  </label>
                  <input
                    id="seatClass"
                    type="text"
                    className="field-input"
                    value={form.seatClass}
                    onChange={(e) => updateField('seatClass', e.target.value)}
                    placeholder={modeMeta.classPlaceholder}
                  />
                  <div className="quick-chips-row">
                    {availableClasses.map((cls) => (
                      <button
                        key={cls}
                        type="button"
                        className={`quick-chip ${
                          form.seatClass.toUpperCase().startsWith(cls.toUpperCase())
                            ? 'is-selected'
                            : ''
                        }`}
                        onClick={() => updateField('seatClass', cls)}
                      >
                        {cls}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="field-wrap">
                  <label className="field-label" htmlFor="whatsappPhone">
                    whatsapp number (+91)
                  </label>
                  <input
                    id="whatsappPhone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    className="field-input"
                    value={form.phone}
                    onChange={(e) =>
                      updateField(
                        'phone',
                        e.target.value.replace(/\D/g, '').slice(0, 10),
                      )
                    }
                    placeholder="10-digit number"
                  />
                </div>
              </div>

              <div className="field-wrap">
                <label className="field-label" htmlFor="ticketNotes">
                  major halts / notes (optional)
                </label>
                <textarea
                  id="ticketNotes"
                  rows={2}
                  className="field-textarea"
                  value={form.notes}
                  onChange={(e) => updateField('notes', e.target.value)}
                  placeholder="e.g. Via Patna, original e-ticket screenshot ready"
                />
              </div>

              {formError ? <p className="host-error">{formError}</p> : null}

              <div className="host-footer-cta">
                <button type="submit" className="glass-arrow-cta">
                  <span>preview ticket</span>
                  <span className="glass-arrow-circle" aria-hidden="true">
                    <SharpArrow className="glass-arrow glass-arrow-primary" />
                    <SharpArrow className="glass-arrow glass-arrow-secondary" />
                  </span>
                </button>
              </div>
            </form>
          </div>
        ) : null}

        {activeTab === 'host' && viewStep === 'preview' ? (
          <div className="host-flow">
            <div className="host-page-head">
              <h1 className="host-title">
                review your <span className="host-title-accent">ticket</span>
              </h1>
              <p className="host-subtitle">
                confirm everything looks right before it goes live to seekers.
              </p>
            </div>

            <div className="boarding-pass-card">
              <div className="boarding-pass-body">
                <div className="bp-top-row">
                  <span className="bp-mode-pill">{previewData.mode}</span>
                </div>

                <h2 className="bp-service-name">{previewData.serviceName}</h2>

                <div className="bp-route-box">
                  <div className="bp-city">
                    <span className="bp-label">from</span>
                    <strong className="bp-city-name">{previewData.from}</strong>
                    {previewData.departureTime ? (
                      <span className="bp-city-time">dep {previewData.departureTime}</span>
                    ) : null}
                  </div>
                  <span className="bp-arrow" aria-hidden="true">
                    <SharpArrow className="bp-arrow-icon" />
                  </span>
                  <div className="bp-city bp-city-right">
                    <span className="bp-label">to</span>
                    <strong className="bp-city-name">{previewData.to}</strong>
                    {previewData.arrivalTime ? (
                      <span className="bp-city-time">arr {previewData.arrivalTime}</span>
                    ) : null}
                  </div>
                </div>

                <div className="bp-details-grid">
                  <div>
                    <span className="bp-label">journey date</span>
                    <p className="bp-val">{formatDisplayDate(previewData.date)}</p>
                  </div>
                  <div>
                    <span className="bp-label">ticket status</span>
                    <p className="bp-val">{previewData.status}</p>
                  </div>
                  <div>
                    <span className="bp-label">class & seat</span>
                    <p className="bp-val">{previewData.seatClass}</p>
                  </div>
                  <div>
                    <span className="bp-label">fare</span>
                    <p className="bp-val bp-fare">
                      <span>₹{previewData.price}</span>
                      <span
                        className={`bp-fare-tag ${
                          previewData.isNegotiable ? 'is-negotiable' : ''
                        }`}
                      >
                        {previewData.isNegotiable ? 'negotiable' : 'fixed'}
                      </span>
                    </p>
                  </div>
                  <div>
                    <span className="bp-label">whatsapp</span>
                    <p className="bp-val">+91 {previewData.phone}</p>
                  </div>
                </div>

                {previewData.notes ? (
                  <p className="bp-notes">{previewData.notes}</p>
                ) : null}
              </div>

              <div className="bp-tear-row" aria-hidden="true">
                <span className="bp-notch bp-notch-left" />
                <span className="bp-dash" />
                <span className="bp-notch bp-notch-right" />
              </div>

              <div className="bp-stub">
                <button
                  type="button"
                  className="bp-edit-btn"
                  onClick={() => setViewStep('form')}
                  disabled={publishing}
                >
                  <SharpArrow direction="left" className="bp-btn-arrow" />
                  <span>edit details</span>
                </button>

                <button
                  type="button"
                  className="glass-arrow-cta"
                  onClick={handleConfirmPublish}
                  disabled={publishing}
                >
                  <span>{publishing ? 'publishing...' : 'confirm & publish'}</span>
                  <span className="glass-arrow-circle" aria-hidden="true">
                    <SharpArrow className="glass-arrow glass-arrow-primary" />
                    <SharpArrow className="glass-arrow glass-arrow-secondary" />
                  </span>
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {activeTab === 'host' && viewStep === 'published' && publishedTicket ? (
          <div className="host-flow">
            <div className="host-page-head">
              <h1 className="host-title">
                your ticket is <span className="host-title-accent">live</span>
              </h1>
              <p className="host-subtitle">
                seekers can now find it and reach you on whatsapp. auto-expires
                after {formatDisplayDate(publishedTicket.date)}.
              </p>
            </div>

            <div className="boarding-pass-card">
              <div className="boarding-pass-body">
                <div className="bp-top-row">
                  <span className="bp-mode-pill">{publishedTicket.mode}</span>
                  <span className="availability-pill status-available">available</span>
                </div>
                <h2 className="bp-service-name">{publishedTicket.serviceName}</h2>
                <div className="bp-route-box">
                  <div className="bp-city">
                    <span className="bp-label">from</span>
                    <strong className="bp-city-name">{publishedTicket.from}</strong>
                    {publishedTicket.departureTime ? (
                      <span className="bp-city-time">dep {publishedTicket.departureTime}</span>
                    ) : null}
                  </div>
                  <span className="bp-arrow" aria-hidden="true">
                    <SharpArrow className="bp-arrow-icon" />
                  </span>
                  <div className="bp-city bp-city-right">
                    <span className="bp-label">to</span>
                    <strong className="bp-city-name">{publishedTicket.to}</strong>
                    {publishedTicket.arrivalTime ? (
                      <span className="bp-city-time">arr {publishedTicket.arrivalTime}</span>
                    ) : null}
                  </div>
                </div>
                <div className="bp-details-grid">
                  <div>
                    <span className="bp-label">date</span>
                    <p className="bp-val">{formatDisplayDate(publishedTicket.date)}</p>
                  </div>
                  <div>
                    <span className="bp-label">ticket status</span>
                    <p className="bp-val">{publishedTicket.status}</p>
                  </div>
                  <div>
                    <span className="bp-label">class & seat</span>
                    <p className="bp-val">{publishedTicket.seatClass}</p>
                  </div>
                  <div>
                    <span className="bp-label">fare</span>
                    <p className="bp-val bp-fare">
                      {publishedTicket.price ? `₹${publishedTicket.price}` : 'negotiable'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bp-tear-row" aria-hidden="true">
                <span className="bp-notch bp-notch-left" />
                <span className="bp-dash" />
                <span className="bp-notch bp-notch-right" />
              </div>

              <div className="bp-stub">
                <button
                  type="button"
                  className="bp-edit-btn"
                  onClick={() => handleCopyShare(publishedTicket, 'published')}
                >
                  {copiedId === 'published'
                    ? 'copied whatsapp post'
                    : 'copy whatsapp post'}
                </button>
                <div className="published-actions-right">
                  <button
                    type="button"
                    className="bp-edit-btn"
                    onClick={handleResetToNew}
                  >
                    + host another
                  </button>
                  <button
                    type="button"
                    className="pill-action-btn"
                    onClick={() => setActiveTab('my-tickets')}
                  >
                    view my tickets
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {activeTab === 'my-tickets' ? (
          <div className="host-flow">
            <div className="host-page-head">
              <h1 className="host-title">
                your <span className="host-title-accent">hosted tickets</span>
              </h1>
              <p className="host-subtitle">
                update status to stop calls once taken — past dates auto-remove.
              </p>
            </div>

            {loadingTickets ? (
              <div className="clean-card empty-state-card">
                <p className="empty-state-text">loading your tickets...</p>
              </div>
            ) : tickets.length === 0 ? (
              <div className="clean-card empty-state-card">
                <p className="empty-state-title">no active tickets yet</p>
                <p className="empty-state-text">
                  host a spare seat and manage its live status right here.
                </p>
                <button
                  type="button"
                  className="pill-action-btn"
                  onClick={() => {
                    setActiveTab('host');
                    setViewStep('form');
                  }}
                >
                  host a ticket
                </button>
              </div>
            ) : (
              <div className="my-tickets-list">
                {tickets.map((ticket) => (
                  <div key={ticket.id} className="boarding-pass-card">
                    <div className="boarding-pass-body">
                      <div className="bp-top-row">
                        <span className="bp-mode-pill">{ticket.mode}</span>
                        <span
                          className={`availability-pill status-${ticket.availability.replace(/\s+/g, '-')}`}
                        >
                          {ticket.availability}
                        </span>
                      </div>

                      <h2 className="bp-service-name">{ticket.serviceName}</h2>

                      <div className="bp-route-box">
                        <div className="bp-city">
                          <span className="bp-label">from</span>
                          <strong className="bp-city-name">{ticket.from}</strong>
                          {ticket.departureTime ? (
                            <span className="bp-city-time">dep {ticket.departureTime}</span>
                          ) : null}
                        </div>
                        <span className="bp-arrow" aria-hidden="true">
                          <SharpArrow className="bp-arrow-icon" />
                        </span>
                        <div className="bp-city bp-city-right">
                          <span className="bp-label">to</span>
                          <strong className="bp-city-name">{ticket.to}</strong>
                          {ticket.arrivalTime ? (
                            <span className="bp-city-time">arr {ticket.arrivalTime}</span>
                          ) : null}
                        </div>
                      </div>

                      <div className="bp-details-grid">
                        <div>
                          <span className="bp-label">date</span>
                          <p className="bp-val">{formatDisplayDate(ticket.date)}</p>
                        </div>
                        <div>
                          <span className="bp-label">ticket status</span>
                          <p className="bp-val">{ticket.status}</p>
                        </div>
                        <div>
                          <span className="bp-label">class & seat</span>
                          <p className="bp-val">{ticket.seatClass}</p>
                        </div>
                        <div>
                          <span className="bp-label">fare</span>
                          <p className="bp-val bp-fare">
                            {ticket.price ? (
                              <>
                                <span>₹{ticket.price}</span>
                                <span
                                  className={`bp-fare-tag ${
                                    ticket.isNegotiable ? 'is-negotiable' : ''
                                  }`}
                                >
                                  {ticket.isNegotiable ? 'negotiable' : 'fixed'}
                                </span>
                              </>
                            ) : (
                              'negotiable'
                            )}
                          </p>
                        </div>
                        <div>
                          <span className="bp-label">whatsapp</span>
                          <p className="bp-val">+91 {ticket.phone}</p>
                        </div>
                      </div>
                    </div>

                    <div className="bp-tear-row" aria-hidden="true">
                      <span className="bp-notch bp-notch-left" />
                      <span className="bp-dash" />
                      <span className="bp-notch bp-notch-right" />
                    </div>

                    <div className="bp-stub my-ticket-stub">
                      <div className="status-toggle-group">
                        {(['available', 'on hold', 'sold']).map((state) => (
                          <button
                            key={state}
                            type="button"
                            className={`mini-status-btn ${
                              ticket.availability === state ? 'is-active' : ''
                            }`}
                            onClick={() => handleAvailabilityChange(ticket.id, state)}
                          >
                            {state}
                          </button>
                        ))}
                      </div>

                      <div className="my-ticket-actions">
                        <button
                          type="button"
                          className="bp-edit-btn"
                          onClick={() => handleCopyShare(ticket, ticket.id)}
                        >
                          {copiedId === ticket.id ? 'copied' : 'copy post'}
                        </button>
                        <button
                          type="button"
                          className="bp-delete-btn"
                          onClick={() => handleDeleteTicket(ticket.id)}
                        >
                          delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}

        {activeTab === 'plan-trip' ? (
          <div className="host-flow">
            <div className="host-page-head">
              <h1 className="host-title">
                plan a <span className="host-title-accent">trip club</span>
              </h1>
              <p className="host-subtitle">
                create holiday squads, split budgets with friends & coordinate on
                whatsapp — ready to build next.
              </p>
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}

export default TicketHostScreen;
