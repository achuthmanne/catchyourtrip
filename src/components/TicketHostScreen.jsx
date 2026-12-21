import { useEffect, useMemo, useRef, useState } from 'react';
import AppNavbar from './AppNavbar';
import SharpArrow from './SharpArrow';
import { TravelModeIllustration } from './TravelModeIcon';
import {
  fetchTrainRouteStops,
  findTrainByNumber,
  searchStations,
  searchTrains,
} from '../utils/railwayLookup';
import {
  fetchFlightSchedule,
  parseFlightNumberInput,
  searchAirports,
} from '../utils/flightLookup';
import {
  addTicket,
  deleteTicket,
  loadHostTickets,
  updateTicketAvailability,
} from '../data/ticketsStore';
import { loadActiveUrgentRequests } from '../data/urgentRequestsStore';
import { doesTicketMatchUrgentRequest } from '../utils/routeMatcher';
import './TicketHostScreen.css';

const MODE_LABELS = {
  train: {
    serviceLabel: 'train name',
    servicePlaceholder: 'auto-filled from train number',
    fromPlaceholder: 'search station (e.g. PGW, Jalandhar)',
    toPlaceholder: 'search station (e.g. TATA, Asansol)',
    classPlaceholder: 'e.g. 3A · Side Lower',
    notesPlaceholder: 'e.g. any extra details (window berth, e-ticket handoff)',
    quickClasses: ['1A', '2A', '3A', '3E', 'SL', 'CC', '2S'],
  },
  bus: {
    serviceLabel: 'bus operator & coach',
    servicePlaceholder: 'e.g. ZingBus Volvo AC Sleeper',
    fromPlaceholder: 'e.g. Jalandhar',
    toPlaceholder: 'e.g. New Delhi',
    classPlaceholder: 'e.g. AC Sleeper · L12',
    notesPlaceholder: 'e.g. any extra details (pickup landmark, luggage, m-ticket)',
    quickClasses: ['AC Sleeper', 'Non-AC Sleeper', 'Volvo', 'AC Seater', 'Semi-Sleeper'],
  },
  flight: {
    serviceLabel: 'airline & flight number',
    servicePlaceholder: 'auto-filled or e.g. IndiGo 6E-2142',
    fromPlaceholder: 'search airport (e.g. DEL, Chandigarh)',
    toPlaceholder: 'search airport (e.g. BLR, Hyderabad)',
    classPlaceholder: 'e.g. Economy · Window 14A',
    notesPlaceholder: 'e.g. any extra details (baggage limit, meal, handoff)',
    quickClasses: ['Economy', 'Premium Economy', 'Business'],
  },
};

const SEAT_PREF_LABELS = {
  any: 'anyone',
  female: 'female only',
  male: 'male only',
};

function formatSeatPrefBadge(pref) {
  if (pref === 'female') return 'female seat only';
  if (pref === 'male') return 'male seat only';
  return '';
}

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

function formatShortDate(dateStr) {
  if (!dateStr) return '';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

function formatRouteTiming(prefix, time, dateStr) {
  const parts = [time, formatShortDate(dateStr)].filter(Boolean);
  return parts.length > 0 ? `${prefix} ${parts.join(' · ')}` : '';
}

function buildWhatsAppShareText(ticket) {
  const modeTitle = ticket.mode.toUpperCase();
  const depText = formatRouteTiming('dep', ticket.departureTime, ticket.date);
  const arrText = formatRouteTiming('arr', ticket.arrivalTime, ticket.arrivalDate);
  const timingLine =
    ticket.mode === 'train' || ticket.mode === 'flight'
      ? depText || arrText
        ? `Timing: ${depText || '—'} → ${arrText || '—'}`
        : null
      : ticket.departureTime
        ? `Time: ${ticket.departureTime}`
        : null;
  const priceLine = ticket.price
    ? `Fare: ₹${ticket.price} (${ticket.isNegotiable ? 'Negotiable' : 'Fixed'})`
    : 'Fare: Negotiable';

  const seatPrefBadge = formatSeatPrefBadge(ticket.seatPreference);

  return [
    `${modeTitle} TICKET AVAILABLE`,
    ticket.serviceName ? `Service: ${ticket.serviceName}` : null,
    ticket.boardingPoint
      ? `From: ${ticket.from} (Boarding: ${ticket.boardingPoint})`
      : `From: ${ticket.from}`,
    ticket.droppingPoint
      ? `To: ${ticket.to} (Dropping: ${ticket.droppingPoint})`
      : `To: ${ticket.to}`,
    `Date: ${formatDisplayDate(ticket.date)}`,
    timingLine,
    ticket.seatClass ? `Class / Seat: ${ticket.seatClass}` : null,
    ticket.mode === 'flight' && ticket.flightStops ? `Type: ${ticket.flightStops}` : null,
    ticket.mode === 'flight' && ticket.baggage ? `Baggage: ${ticket.baggage}` : null,
    seatPrefBadge ? `Seat For: ${seatPrefBadge}` : null,
    ticket.mode === 'train' && ticket.status ? `Status: ${ticket.status}` : null,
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
    flightNumber: '',
    serviceName: '',
    from: '',
    to: '',
    boardingPoint: '',
    droppingPoint: '',
    date: '',
    arrivalDate: '',
    departureTime: '',
    arrivalTime: '',
    seatClass: '',
    seatPreference: 'any',
    flightStops: 'non-stop',
    baggage: '15kg + 7kg',
    status: 'Confirmed',
    price: '',
    isNegotiable: false,
    phone: currentUser?.phone || '',
    notes: '',
  };
}

function buildHostToSeekerWhatsAppHref(req, ticket) {
  const servicePart = ticket?.serviceName ? ` (${ticket.serviceName})` : '';
  const farePart = ticket?.price
    ? `Fare: ₹${ticket.price}${ticket.isNegotiable ? ' (Negotiable)' : ' (Fixed)'}`
    : '';
  const text = [
    `Hi ${req.requesterName || ''}!`,
    `I saw your urgent ticket request on catch your trip for ${req.from} → ${req.to} on ${formatDisplayDate(req.date)}.`,
    ticket?.from && ticket?.to
      ? `I have a spare ${ticket.mode || ''} ticket${servicePart}: ${ticket.from} → ${ticket.to}.`
      : null,
    farePart || null,
    '',
    'Still need it?',
  ]
    .filter(Boolean)
    .join('\n');

  return `https://wa.me/91${req.phone}?text=${encodeURIComponent(text)}`;
}

function UrgentMatchSuggestions({ matches, ticketContext }) {
  if (!matches || matches.length === 0) return null;

  return (
    <div
      className="urgent-match-box"
      role="region"
      aria-label="Matching urgent ticket requests"
    >
      <div className="urgent-match-head">
        <span className="urgent-match-badge">
          {matches.length}{' '}
          {matches.length === 1 ? 'urgent request matches' : 'urgent requests match'}
        </span>
        <span className="urgent-match-sub">
          travelers actively looking for this route & date
        </span>
      </div>

      <div className="urgent-match-list">
        {matches.map((req) => (
          <div key={req.id} className="urgent-match-row">
            <div className="urgent-match-info">
              <strong className="urgent-match-route">
                <span>{req.from}</span>
                <SharpArrow className="urgent-match-arrow" />
                <span>{req.to}</span>
              </strong>
              <span className="urgent-match-meta">
                {req.requesterName} · {req.mode || 'train'} · {formatDisplayDate(req.date)}
                {req.matchType === 'via' ? ' · via stop match' : ''}
              </span>
            </div>
            <a
              href={buildHostToSeekerWhatsAppHref(req, ticketContext)}
              target="_blank"
              rel="noreferrer"
              className="urgent-match-wa"
            >
              <span>message on whatsapp</span>
              <SharpArrow className="urgent-match-cta-arrow" />
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}

function TicketHostScreen({ currentUser, onSignOut, onSwitchPath, onBackHome }) {
  const [activeTab, setActiveTab] = useState('host');
  const [viewStep, setViewStep] = useState('form');
  const [form, setForm] = useState(() => createInitialForm(currentUser));
  const [formRouteStops, setFormRouteStops] = useState([]);
  const [trainSuggestions, setTrainSuggestions] = useState([]);
  const [fromSuggestions, setFromSuggestions] = useState([]);
  const [toSuggestions, setToSuggestions] = useState([]);
  const [formError, setFormError] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [publishedTicket, setPublishedTicket] = useState(null);
  const [copiedId, setCopiedId] = useState('');
  const [tickets, setTickets] = useState([]);
  const [urgentRequests, setUrgentRequests] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(Boolean(currentUser?.id));
  const flightLookupTimerRef = useRef(null);

  const todayIso = getTodayIsoDate();
  const modeMeta = MODE_LABELS[form.mode];

  useEffect(
    () => () => {
      if (flightLookupTimerRef.current) {
        clearTimeout(flightLookupTimerRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    let cancelled = false;
    loadActiveUrgentRequests().then((rows) => {
      if (!cancelled) setUrgentRequests(rows);
    });
    return () => {
      cancelled = true;
    };
  }, []);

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

    if (Array.isArray(train.stops) && train.stops.length > 0) {
      setFormRouteStops(train.stops);
    } else if (/^\d{5}$/.test(String(train.number || ''))) {
      fetchTrainRouteStops(String(train.number)).then((info) => {
        if (info && Array.isArray(info.stops)) {
          setFormRouteStops(info.stops);
        }
      });
    }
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
          stops: liveInfo.stops,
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

  const handleFlightNumberChange = (value) => {
    const cleanInput = value.toUpperCase().replace(/[^A-Z0-9-\s]/g, '').slice(0, 10);
    const parsed = parseFlightNumberInput(cleanInput);

    setForm((prev) => ({
      ...prev,
      flightNumber: cleanInput,
      serviceName: parsed.serviceLabel || prev.serviceName,
    }));
    if (formError) setFormError('');

    if (flightLookupTimerRef.current) {
      clearTimeout(flightLookupTimerRef.current);
    }

    if (!parsed.isComplete) return;

    flightLookupTimerRef.current = setTimeout(async () => {
      const info = await fetchFlightSchedule(parsed.iata, form.date);
      if (!info) return;

      setForm((prev) => {
        if (parseFlightNumberInput(prev.flightNumber).iata !== parsed.iata) {
          return prev;
        }
        const resolvedAirline = info.airlineName || parsed.airlineName;
        return {
          ...prev,
          serviceName: resolvedAirline
            ? `${resolvedAirline} ${parsed.displayNumber}`
            : prev.serviceName || parsed.displayNumber,
          from: info.from || prev.from,
          to: info.to || prev.to,
          departureTime: info.departureTime || prev.departureTime,
          arrivalTime: info.arrivalTime || prev.arrivalTime,
        };
      });
    }, 450);
  };

  const handleStationInput = async (field, value) => {
    updateField(field, value);
    if (form.mode !== 'train' && form.mode !== 'flight') return;

    if (value.trim().length >= 2) {
      const matches =
        form.mode === 'flight'
          ? searchAirports(value, 6)
          : await searchStations(value, 6);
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
    if (form.mode === 'flight' && !form.serviceName.trim() && !form.flightNumber.trim()) {
      setFormError('enter a flight number or airline name');
      return;
    }
    if (form.mode === 'bus' && !form.serviceName.trim()) {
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
    if (
      (form.mode === 'train' || form.mode === 'flight') &&
      form.arrivalDate &&
      form.arrivalDate < form.date
    ) {
      setFormError('arrival date cannot be before journey date');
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
            : form.mode === 'flight' && form.flightNumber.trim()
              ? parseFlightNumberInput(form.flightNumber).serviceLabel
              : `${form.mode.toUpperCase()} Ticket`);

      const result = await addTicket({
        hostId: currentUser?.id,
        mode: form.mode,
        trainNumber: cleanTrainNo,
        routeStops,
        serviceName: resolvedServiceName,
        from: form.from.trim(),
        to: form.to.trim(),
        boardingPoint: form.mode === 'bus' ? form.boardingPoint.trim() : '',
        droppingPoint: form.mode === 'bus' ? form.droppingPoint.trim() : '',
        date: form.date,
        arrivalDate:
          form.mode === 'train' || form.mode === 'flight' ? form.arrivalDate : '',
        departureTime: form.departureTime.trim(),
        arrivalTime:
          form.mode === 'train' || form.mode === 'flight'
            ? form.arrivalTime.trim()
            : '',
        seatClass: form.seatClass.trim() || 'Standard',
        seatPreference: form.mode === 'bus' ? form.seatPreference : 'any',
        flightStops: form.mode === 'flight' ? form.flightStops : 'non-stop',
        baggage: form.mode === 'flight' ? form.baggage : '15kg + 7kg',
        status: form.mode === 'train' ? form.status.trim() || 'Confirmed' : 'Confirmed',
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
    setFormRouteStops([]);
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
    routeStops: formRouteStops,
    serviceName:
      form.serviceName.trim() ||
      (form.mode === 'flight' && form.flightNumber.trim()
        ? parseFlightNumberInput(form.flightNumber).serviceLabel
        : `Train ${form.trainNumber.trim()}`),
    from: form.from.trim(),
    to: form.to.trim(),
    boardingPoint: form.mode === 'bus' ? form.boardingPoint.trim() : '',
    droppingPoint: form.mode === 'bus' ? form.droppingPoint.trim() : '',
    date: form.date,
    arrivalDate:
      form.mode === 'train' || form.mode === 'flight' ? form.arrivalDate : '',
    departureTime: form.departureTime.trim(),
    arrivalTime:
      form.mode === 'train' || form.mode === 'flight'
        ? form.arrivalTime.trim()
        : '',
    seatClass: form.seatClass.trim() || 'Standard',
    seatPreference: form.mode === 'bus' ? form.seatPreference : 'any',
    flightStops: form.mode === 'flight' ? form.flightStops : 'non-stop',
    baggage: form.mode === 'flight' ? form.baggage : '15kg + 7kg',
    status: form.mode === 'train' ? form.status.trim() || 'Confirmed' : 'Confirmed',
    price: form.price.trim(),
    isNegotiable: form.isNegotiable,
    phone: form.phone.trim(),
    notes: form.notes.trim(),
  };

  const getMatchesForTicket = (ticketLike) => {
    if (!urgentRequests.length || !ticketLike?.date) return [];
    const matched = [];
    for (const req of urgentRequests) {
      const res = doesTicketMatchUrgentRequest(ticketLike, req);
      if (res.matched) {
        matched.push({ ...req, matchType: res.matchType });
      }
    }
    return matched;
  };

  const draftMatches = useMemo(() => {
    if (!urgentRequests.length || !form.date || !form.from.trim() || !form.to.trim()) {
      return [];
    }
    const draftTicket = {
      mode: form.mode,
      availability: 'available',
      from: form.from,
      to: form.to,
      date: form.date,
      routeStops: formRouteStops,
      notes: form.notes,
    };
    return urgentRequests.reduce((acc, req) => {
      const res = doesTicketMatchUrgentRequest(draftTicket, req);
      if (res.matched) acc.push({ ...req, matchType: res.matchType });
      return acc;
    }, []);
  }, [urgentRequests, form.mode, form.from, form.to, form.date, form.notes, formRouteStops]);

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
              <div className="mode-bar-wrap">
                <div
                  className="mode-selector"
                  role="tablist"
                  aria-label="Travel mode"
                  style={{
                    '--mode-index': Math.max(
                      0,
                      ['train', 'bus', 'flight'].indexOf(form.mode),
                    ),
                  }}
                >
                  {(['train', 'bus', 'flight']).map((modeKey) => (
                    <button
                      key={modeKey}
                      type="button"
                      role="tab"
                      aria-selected={form.mode === modeKey}
                      className={`mode-tab ${form.mode === modeKey ? 'is-active' : ''}`}
                      onClick={() => {
                        setFormRouteStops([]);
                        setTrainSuggestions([]);
                        setFromSuggestions([]);
                        setToSuggestions([]);
                        if (flightLookupTimerRef.current) {
                          clearTimeout(flightLookupTimerRef.current);
                        }
                        setForm((prev) => ({
                          ...prev,
                          mode: modeKey,
                          trainNumber: '',
                          flightNumber: '',
                          serviceName: '',
                          boardingPoint: '',
                          droppingPoint: '',
                          arrivalDate: '',
                          departureTime: '',
                          arrivalTime: '',
                          seatPreference: 'any',
                          flightStops: 'non-stop',
                          baggage: '15kg + 7kg',
                          status: 'Confirmed',
                        }));
                      }}
                    >
                      <span className="mode-icon-wrap" aria-hidden="true">
                        <TravelModeIllustration
                          mode={modeKey}
                          active={form.mode === modeKey}
                        />
                      </span>
                      <span className="mode-tab-label">{modeKey}</span>
                    </button>
                  ))}
                  <span className="mode-active-slot" aria-hidden="true">
                    <span className="mode-active-bar" />
                  </span>
                </div>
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
              ) : form.mode === 'flight' ? (
                <div className="train-lookup-block">
                  <div className="train-lookup-grid">
                    <div className="field-wrap">
                      <label className="field-label" htmlFor="flightNumber">
                        flight number
                      </label>
                      <input
                        id="flightNumber"
                        type="text"
                        className="field-input"
                        value={form.flightNumber}
                        onChange={(e) => handleFlightNumberChange(e.target.value)}
                        placeholder="e.g. 6E-2142 or AI-806"
                        autoComplete="off"
                      />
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
                    airline auto-fills from flight code — feel free to edit route or timings manually.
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

              {form.mode === 'bus' ? (
                <div className="two-col-grid">
                  <div className="field-wrap">
                    <label className="field-label" htmlFor="boardingPoint">
                      boarding point (optional)
                    </label>
                    <input
                      id="boardingPoint"
                      type="text"
                      className="field-input"
                      value={form.boardingPoint}
                      onChange={(e) => updateField('boardingPoint', e.target.value)}
                      placeholder="e.g. LPU Main Gate / PAP Chowk"
                    />
                  </div>

                  <div className="field-wrap">
                    <label className="field-label" htmlFor="droppingPoint">
                      dropping point (optional)
                    </label>
                    <input
                      id="droppingPoint"
                      type="text"
                      className="field-input"
                      value={form.droppingPoint}
                      onChange={(e) => updateField('droppingPoint', e.target.value)}
                      placeholder="e.g. Kashmere Gate ISBT"
                    />
                  </div>
                </div>
              ) : null}

              {form.mode === 'train' || form.mode === 'flight' ? (
                <>
                  <div className="two-col-grid">
                    <div className="field-wrap">
                      <label className="field-label" htmlFor="journeyDate">
                        departure (date & time)
                      </label>
                      <div className="split-datetime-box">
                        <input
                          id="journeyDate"
                          type="date"
                          min={todayIso}
                          className="split-dt-input"
                          aria-label="Departure date"
                          value={form.date}
                          onChange={(e) => {
                            const nextDate = e.target.value;
                            setForm((prev) => ({
                              ...prev,
                              date: nextDate,
                              arrivalDate:
                                prev.arrivalDate && nextDate && prev.arrivalDate < nextDate
                                  ? nextDate
                                  : prev.arrivalDate,
                            }));
                            if (formError) setFormError('');
                          }}
                        />
                        <span className="split-dt-divider" aria-hidden="true" />
                        <input
                          id="departureTime"
                          type="time"
                          className="split-dt-input"
                          aria-label="Departure time"
                          value={form.departureTime}
                          onChange={(e) => updateField('departureTime', e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="field-wrap">
                      <label className="field-label" htmlFor="arrivalDate">
                        arrival (date & time)
                      </label>
                      <div className="split-datetime-box">
                        <input
                          id="arrivalDate"
                          type="date"
                          min={form.date || todayIso}
                          className="split-dt-input"
                          aria-label="Arrival date"
                          value={form.arrivalDate}
                          onChange={(e) => updateField('arrivalDate', e.target.value)}
                        />
                        <span className="split-dt-divider" aria-hidden="true" />
                        <input
                          id="arrivalTime"
                          type="time"
                          className="split-dt-input"
                          aria-label="Arrival time"
                          value={form.arrivalTime}
                          onChange={(e) => updateField('arrivalTime', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="two-col-grid">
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
                        placeholder={form.mode === 'flight' ? 'e.g. 4200' : 'e.g. 1200'}
                      />
                    </div>

                    <div className="field-wrap">
                      <span className="field-label">fare type</span>
                      <div className="radio-row" role="radiogroup" aria-label="Fare type">
                        <label className="radio-option">
                          <input
                            type="radio"
                            name="fareType"
                            className="radio-native"
                            checked={!form.isNegotiable}
                            onChange={() => updateField('isNegotiable', false)}
                          />
                          <span className="radio-circle" aria-hidden="true">
                            <span className="radio-dot" />
                          </span>
                          <span>fixed price</span>
                        </label>
                        <label className="radio-option">
                          <input
                            type="radio"
                            name="fareType"
                            className="radio-native"
                            checked={form.isNegotiable}
                            onChange={() => updateField('isNegotiable', true)}
                          />
                          <span className="radio-circle" aria-hidden="true">
                            <span className="radio-dot" />
                          </span>
                          <span>negotiable</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <>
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
                      <label className="field-label" htmlFor="journeyTime">
                        {form.mode === 'bus' ? 'departure time' : 'journey time'}
                      </label>
                      <input
                        id="journeyTime"
                        type="time"
                        className="field-input"
                        value={form.departureTime}
                        onChange={(e) => updateField('departureTime', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="two-col-grid">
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

                    <div className="field-wrap">
                      <span className="field-label">fare type</span>
                      <div className="radio-row" role="radiogroup" aria-label="Fare type">
                        <label className="radio-option">
                          <input
                            type="radio"
                            name="fareType"
                            className="radio-native"
                            checked={!form.isNegotiable}
                            onChange={() => updateField('isNegotiable', false)}
                          />
                          <span className="radio-circle" aria-hidden="true">
                            <span className="radio-dot" />
                          </span>
                          <span>fixed price</span>
                        </label>
                        <label className="radio-option">
                          <input
                            type="radio"
                            name="fareType"
                            className="radio-native"
                            checked={form.isNegotiable}
                            onChange={() => updateField('isNegotiable', true)}
                          />
                          <span className="radio-circle" aria-hidden="true">
                            <span className="radio-dot" />
                          </span>
                          <span>negotiable</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </>
              )}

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

              {form.mode === 'train' ? (
                <div className="field-wrap seat-pref-field">
                  <span className="field-label">ticket status</span>
                  <div
                    className="radio-row radio-row-wide"
                    role="radiogroup"
                    aria-label="Ticket status"
                  >
                    {(['Confirmed', 'RAC', 'Waitlist']).map((statusOpt) => (
                      <label key={statusOpt} className="radio-option">
                        <input
                          type="radio"
                          name="ticketStatus"
                          className="radio-native"
                          value={statusOpt}
                          checked={form.status === statusOpt}
                          onChange={() => updateField('status', statusOpt)}
                        />
                        <span className="radio-circle" aria-hidden="true">
                          <span className="radio-dot" />
                        </span>
                        <span>{statusOpt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ) : form.mode === 'bus' ? (
                <div className="field-wrap seat-pref-field">
                  <span className="field-label">seat allowed for</span>
                  <div
                    className="radio-row radio-row-wide"
                    role="radiogroup"
                    aria-label="Seat allowed for"
                  >
                    {(['any', 'female', 'male']).map((prefKey) => (
                      <label key={prefKey} className="radio-option">
                        <input
                          type="radio"
                          name="seatPreference"
                          className="radio-native"
                          value={prefKey}
                          checked={form.seatPreference === prefKey}
                          onChange={() => updateField('seatPreference', prefKey)}
                        />
                        <span className="radio-circle" aria-hidden="true">
                          <span className="radio-dot" />
                        </span>
                        <span>{SEAT_PREF_LABELS[prefKey]}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ) : form.mode === 'flight' ? (
                <div className="two-col-grid seat-pref-field">
                  <div className="field-wrap">
                    <span className="field-label">flight type</span>
                    <div className="radio-row" role="radiogroup" aria-label="Flight type">
                      {(['non-stop', '1 stop', '2+ stops']).map((stopOpt) => (
                        <label key={stopOpt} className="radio-option">
                          <input
                            type="radio"
                            name="flightStops"
                            className="radio-native"
                            value={stopOpt}
                            checked={form.flightStops === stopOpt}
                            onChange={() => updateField('flightStops', stopOpt)}
                          />
                          <span className="radio-circle" aria-hidden="true">
                            <span className="radio-dot" />
                          </span>
                          <span>{stopOpt}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="field-wrap">
                    <span className="field-label">baggage allowance</span>
                    <div
                      className="radio-row radio-row-wide"
                      role="radiogroup"
                      aria-label="Baggage allowance"
                    >
                      {(['15kg + 7kg', '7kg cabin only']).map((bagOpt) => (
                        <label key={bagOpt} className="radio-option">
                          <input
                            type="radio"
                            name="baggage"
                            className="radio-native"
                            value={bagOpt}
                            checked={form.baggage === bagOpt}
                            onChange={() => updateField('baggage', bagOpt)}
                          />
                          <span className="radio-circle" aria-hidden="true">
                            <span className="radio-dot" />
                          </span>
                          <span>{bagOpt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}

              <div className="field-wrap">
                <label className="field-label" htmlFor="ticketNotes">
                  notes (optional)
                </label>
                <textarea
                  id="ticketNotes"
                  rows={2}
                  className="field-textarea"
                  value={form.notes}
                  onChange={(e) => updateField('notes', e.target.value)}
                  placeholder={modeMeta.notesPlaceholder}
                />
              </div>

              {formError ? <p className="host-error">{formError}</p> : null}

              <UrgentMatchSuggestions
                matches={draftMatches}
                ticketContext={previewData}
              />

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
                  <div className="my-ticket-badges">
                    <span className="bp-mode-pill">{previewData.mode}</span>
                    {previewData.mode === 'flight' && previewData.flightStops ? (
                      <span className="bp-pref-pill">{previewData.flightStops}</span>
                    ) : null}
                    {formatSeatPrefBadge(previewData.seatPreference) ? (
                      <span className="bp-pref-pill">
                        {formatSeatPrefBadge(previewData.seatPreference)}
                      </span>
                    ) : null}
                  </div>
                </div>

                <h2 className="bp-service-name">{previewData.serviceName}</h2>

                <div className="bp-route-box">
                  <div className="bp-city">
                    <span className="bp-label">from</span>
                    <strong className="bp-city-name">{previewData.from}</strong>
                    {previewData.boardingPoint ? (
                      <span className="bp-city-point">
                        boarding · {previewData.boardingPoint}
                      </span>
                    ) : null}
                    {(previewData.mode === 'train' || previewData.mode === 'flight') &&
                    formatRouteTiming(
                      'dep',
                      previewData.departureTime,
                      previewData.date,
                    ) ? (
                      <span className="bp-city-time">
                        {formatRouteTiming(
                          'dep',
                          previewData.departureTime,
                          previewData.date,
                        )}
                      </span>
                    ) : null}
                  </div>
                  <span className="bp-arrow" aria-hidden="true">
                    <SharpArrow className="bp-arrow-icon" />
                  </span>
                  <div className="bp-city bp-city-right">
                    <span className="bp-label">to</span>
                    <strong className="bp-city-name">{previewData.to}</strong>
                    {previewData.droppingPoint ? (
                      <span className="bp-city-point">
                        dropping · {previewData.droppingPoint}
                      </span>
                    ) : null}
                    {(previewData.mode === 'train' || previewData.mode === 'flight') &&
                    formatRouteTiming(
                      'arr',
                      previewData.arrivalTime,
                      previewData.arrivalDate,
                    ) ? (
                      <span className="bp-city-time">
                        {formatRouteTiming(
                          'arr',
                          previewData.arrivalTime,
                          previewData.arrivalDate,
                        )}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="bp-details-grid">
                  <div>
                    <span className="bp-label">
                      {previewData.mode === 'bus' ? 'date & time' : 'journey date'}
                    </span>
                    <p className="bp-val">
                      {formatDisplayDate(previewData.date)}
                      {previewData.mode === 'bus' && previewData.departureTime
                        ? ` · ${previewData.departureTime}`
                        : ''}
                    </p>
                  </div>
                  {previewData.mode === 'train' ? (
                    <div>
                      <span className="bp-label">ticket status</span>
                      <p className="bp-val">{previewData.status}</p>
                    </div>
                  ) : previewData.mode === 'flight' ? (
                    <div>
                      <span className="bp-label">baggage</span>
                      <p className="bp-val">{previewData.baggage}</p>
                    </div>
                  ) : null}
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
                  <div className="my-ticket-badges">
                    <span className="bp-mode-pill">{publishedTicket.mode}</span>
                    {publishedTicket.mode === 'flight' && publishedTicket.flightStops ? (
                      <span className="bp-pref-pill">{publishedTicket.flightStops}</span>
                    ) : null}
                    {formatSeatPrefBadge(publishedTicket.seatPreference) ? (
                      <span className="bp-pref-pill">
                        {formatSeatPrefBadge(publishedTicket.seatPreference)}
                      </span>
                    ) : null}
                  </div>
                  <span className="availability-pill status-available">available</span>
                </div>
                <h2 className="bp-service-name">{publishedTicket.serviceName}</h2>
                <div className="bp-route-box">
                  <div className="bp-city">
                    <span className="bp-label">from</span>
                    <strong className="bp-city-name">{publishedTicket.from}</strong>
                    {publishedTicket.boardingPoint ? (
                      <span className="bp-city-point">
                        boarding · {publishedTicket.boardingPoint}
                      </span>
                    ) : null}
                    {(publishedTicket.mode === 'train' ||
                      publishedTicket.mode === 'flight') &&
                    formatRouteTiming(
                      'dep',
                      publishedTicket.departureTime,
                      publishedTicket.date,
                    ) ? (
                      <span className="bp-city-time">
                        {formatRouteTiming(
                          'dep',
                          publishedTicket.departureTime,
                          publishedTicket.date,
                        )}
                      </span>
                    ) : null}
                  </div>
                  <span className="bp-arrow" aria-hidden="true">
                    <SharpArrow className="bp-arrow-icon" />
                  </span>
                  <div className="bp-city bp-city-right">
                    <span className="bp-label">to</span>
                    <strong className="bp-city-name">{publishedTicket.to}</strong>
                    {publishedTicket.droppingPoint ? (
                      <span className="bp-city-point">
                        dropping · {publishedTicket.droppingPoint}
                      </span>
                    ) : null}
                    {(publishedTicket.mode === 'train' ||
                      publishedTicket.mode === 'flight') &&
                    formatRouteTiming(
                      'arr',
                      publishedTicket.arrivalTime,
                      publishedTicket.arrivalDate,
                    ) ? (
                      <span className="bp-city-time">
                        {formatRouteTiming(
                          'arr',
                          publishedTicket.arrivalTime,
                          publishedTicket.arrivalDate,
                        )}
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="bp-details-grid">
                  <div>
                    <span className="bp-label">date</span>
                    <p className="bp-val">{formatDisplayDate(publishedTicket.date)}</p>
                  </div>
                  {publishedTicket.mode === 'train' ? (
                    <div>
                      <span className="bp-label">ticket status</span>
                      <p className="bp-val">{publishedTicket.status}</p>
                    </div>
                  ) : publishedTicket.mode === 'flight' ? (
                    <div>
                      <span className="bp-label">baggage</span>
                      <p className="bp-val">{publishedTicket.baggage}</p>
                    </div>
                  ) : (
                    <div>
                      <span className="bp-label">departure time</span>
                      <p className="bp-val">{publishedTicket.departureTime || '—'}</p>
                    </div>
                  )}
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
            <UrgentMatchSuggestions
              matches={getMatchesForTicket(publishedTicket)}
              ticketContext={publishedTicket}
            />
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
                        <div className="my-ticket-badges">
                          <span className="bp-mode-pill">{ticket.mode}</span>
                          {ticket.mode === 'flight' && ticket.flightStops ? (
                            <span className="bp-pref-pill">{ticket.flightStops}</span>
                          ) : null}
                          {formatSeatPrefBadge(ticket.seatPreference) ? (
                            <span className="bp-pref-pill">
                              {formatSeatPrefBadge(ticket.seatPreference)}
                            </span>
                          ) : null}
                        </div>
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
                          {ticket.boardingPoint ? (
                            <span className="bp-city-point">
                              boarding · {ticket.boardingPoint}
                            </span>
                          ) : null}
                          {(ticket.mode === 'train' || ticket.mode === 'flight') &&
                          formatRouteTiming(
                            'dep',
                            ticket.departureTime,
                            ticket.date,
                          ) ? (
                            <span className="bp-city-time">
                              {formatRouteTiming(
                                'dep',
                                ticket.departureTime,
                                ticket.date,
                              )}
                            </span>
                          ) : null}
                        </div>
                        <span className="bp-arrow" aria-hidden="true">
                          <SharpArrow className="bp-arrow-icon" />
                        </span>
                        <div className="bp-city bp-city-right">
                          <span className="bp-label">to</span>
                          <strong className="bp-city-name">{ticket.to}</strong>
                          {ticket.droppingPoint ? (
                            <span className="bp-city-point">
                              dropping · {ticket.droppingPoint}
                            </span>
                          ) : null}
                          {(ticket.mode === 'train' || ticket.mode === 'flight') &&
                          formatRouteTiming(
                            'arr',
                            ticket.arrivalTime,
                            ticket.arrivalDate,
                          ) ? (
                            <span className="bp-city-time">
                              {formatRouteTiming(
                                'arr',
                                ticket.arrivalTime,
                                ticket.arrivalDate,
                              )}
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div className="bp-details-grid">
                        <div>
                          <span className="bp-label">
                            {ticket.mode === 'bus' ? 'date & time' : 'date'}
                          </span>
                          <p className="bp-val">
                            {formatDisplayDate(ticket.date)}
                            {ticket.mode === 'bus' && ticket.departureTime
                              ? ` · ${ticket.departureTime}`
                              : ''}
                          </p>
                        </div>
                        {ticket.mode === 'train' ? (
                          <div>
                            <span className="bp-label">ticket status</span>
                            <p className="bp-val">{ticket.status}</p>
                          </div>
                        ) : ticket.mode === 'flight' ? (
                          <div>
                            <span className="bp-label">baggage</span>
                            <p className="bp-val">{ticket.baggage}</p>
                          </div>
                        ) : null}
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

                    <UrgentMatchSuggestions
                      matches={getMatchesForTicket(ticket)}
                      ticketContext={ticket}
                    />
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
