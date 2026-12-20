import { supabase } from '../lib/supabaseClient';

let trainsCache = null;
let stationsCache = null;
let trainsPromise = null;
let stationsPromise = null;

function formatTitleCase(text) {
  if (!text) return '';
  return text
    .toLowerCase()
    .split(/\s+/)
    .map((word) => {
      if (word === 'jn' || word === 'trm' || word === 'bg' || word === 'mg') {
        return word.charAt(0).toUpperCase() + word.slice(1);
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

export async function loadTrainsMap() {
  if (trainsCache) return trainsCache;
  if (!trainsPromise) {
    trainsPromise = fetch('/data/trains.json')
      .then((res) => (res.ok ? res.json() : {}))
      .then((data) => {
        trainsCache = data || {};
        return trainsCache;
      })
      .catch(() => ({}));
  }
  return trainsPromise;
}

export async function loadStationsList() {
  if (stationsCache) return stationsCache;
  if (!stationsPromise) {
    stationsPromise = fetch('/data/stations.json')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        stationsCache = Array.isArray(data) ? data : [];
        return stationsCache;
      })
      .catch(() => []);
  }
  return stationsPromise;
}

export async function findTrainByNumber(trainNo) {
  const clean = String(trainNo || '').replace(/\D/g, '');
  if (clean.length !== 5) return null;
  const map = await loadTrainsMap();
  const entry = map[clean];
  if (!entry) return null;
  return {
    number: clean,
    name: entry.n,
    fromCode: entry.fc || '',
    fromName: formatTitleCase(entry.fn),
    toCode: entry.tc || '',
    toName: formatTitleCase(entry.tn),
    departure: entry.d || '',
    arrival: entry.a || '',
    classes: Array.isArray(entry.c) ? entry.c : [],
    via: entry.v || '',
  };
}

export async function searchTrains(query, limit = 6) {
  const q = String(query || '').trim().toLowerCase();
  if (q.length < 2) return [];
  const map = await loadTrainsMap();
  const results = [];

  for (const [number, entry] of Object.entries(map)) {
    if (
      number.startsWith(q) ||
      (entry.n && entry.n.toLowerCase().includes(q))
    ) {
      results.push({
        number,
        name: entry.n,
        fromCode: entry.fc || '',
        fromName: formatTitleCase(entry.fn),
        toCode: entry.tc || '',
        toName: formatTitleCase(entry.tn),
        departure: entry.d || '',
        arrival: entry.a || '',
        classes: Array.isArray(entry.c) ? entry.c : [],
        via: entry.v || '',
      });
      if (results.length >= limit) break;
    }
  }

  return results;
}

export async function searchStations(query, limit = 6) {
  const q = String(query || '').trim().toLowerCase();
  if (q.length < 2) return [];
  const list = await loadStationsList();

  const exactCode = [];
  const startsWith = [];
  const includes = [];

  for (const station of list) {
    const codeLower = station.c.toLowerCase();
    const nameLower = station.n.toLowerCase();

    if (codeLower === q) {
      exactCode.push(station);
    } else if (codeLower.startsWith(q) || nameLower.startsWith(q)) {
      startsWith.push(station);
    } else if (nameLower.includes(q)) {
      includes.push(station);
    }
  }

  return [...exactCode, ...startsWith, ...includes]
    .slice(0, limit)
    .map((station) => ({
      code: station.c,
      name: formatTitleCase(station.n),
      label: `${formatTitleCase(station.n)} (${station.c})`,
    }));
}

export async function fetchTrainRouteStops(trainNo) {
  const clean = String(trainNo || '').replace(/\D/g, '');
  if (clean.length !== 5) return null;

  try {
    const { data: cached } = await supabase
      .from('train_routes')
      .select('train_number, train_name, stops')
      .eq('train_number', clean)
      .maybeSingle();

    if (cached && Array.isArray(cached.stops) && cached.stops.length > 0) {
      return {
        trainNumber: cached.train_number,
        trainName: cached.train_name,
        stops: cached.stops,
      };
    }

    const { data: fnData, error: fnError } = await supabase.functions.invoke(
      'train-route',
      { body: { trainNumber: clean } },
    );

    if (!fnError && fnData?.ok && Array.isArray(fnData.stops)) {
      return {
        trainNumber: fnData.trainNumber || clean,
        trainName: fnData.trainName || '',
        stops: fnData.stops,
      };
    }
  } catch {
    // Gracefully fall back if Edge Function is not yet deployed or offline
  }

  return null;
}
