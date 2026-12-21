import { supabase } from '../lib/supabaseClient';

export const AIRLINE_CODES = {
  '6E': 'IndiGo',
  AI: 'Air India',
  IX: 'Air India Express',
  QP: 'Akasa Air',
  SG: 'SpiceJet',
  I5: 'AIX Connect',
  '9I': 'Alliance Air',
  S5: 'Star Air',
  EK: 'Emirates',
  QR: 'Qatar Airways',
  EY: 'Etihad Airways',
  SQ: 'Singapore Airlines',
  LH: 'Lufthansa',
  BA: 'British Airways',
};

export const INDIAN_AIRPORTS = [
  { code: 'DEL', city: 'New Delhi', airport: 'Indira Gandhi International' },
  { code: 'BOM', city: 'Mumbai', airport: 'Chhatrapati Shivaji Maharaj Intl' },
  { code: 'BLR', city: 'Bengaluru', airport: 'Kempegowda International' },
  { code: 'HYD', city: 'Hyderabad', airport: 'Rajiv Gandhi International' },
  { code: 'MAA', city: 'Chennai', airport: 'Chennai International' },
  { code: 'CCU', city: 'Kolkata', airport: 'Netaji Subhas Chandra Bose Intl' },
  { code: 'IXC', city: 'Chandigarh', airport: 'Shaheed Bhagat Singh Intl' },
  { code: 'ATQ', city: 'Amritsar', airport: 'Sri Guru Ram Dass Jee Intl' },
  { code: 'PAT', city: 'Patna', airport: 'Jay Prakash Narayan Intl' },
  { code: 'IXR', city: 'Ranchi', airport: 'Birsa Munda Airport' },
  { code: 'LKO', city: 'Lucknow', airport: 'Chaudhary Charan Singh Intl' },
  { code: 'JAI', city: 'Jaipur', airport: 'Jaipur International' },
  { code: 'GAU', city: 'Guwahati', airport: 'Lokpriya Gopinath Bordoloi Intl' },
  { code: 'BBI', city: 'Bhubaneswar', airport: 'Biju Patnaik International' },
  { code: 'VTZ', city: 'Visakhapatnam', airport: 'Visakhapatnam International' },
  { code: 'VGA', city: 'Vijayawada', airport: 'Vijayawada International' },
  { code: 'TIR', city: 'Tirupati', airport: 'Tirupati International' },
  { code: 'RJA', city: 'Rajahmundry', airport: 'Rajahmundry Airport' },
  { code: 'PNQ', city: 'Pune', airport: 'Pune International' },
  { code: 'AMD', city: 'Ahmedabad', airport: 'Sardar Vallabhbhai Patel Intl' },
  { code: 'COK', city: 'Kochi', airport: 'Cochin International' },
  { code: 'TRV', city: 'Thiruvananthapuram', airport: 'Thiruvananthapuram Intl' },
  { code: 'CCJ', city: 'Kozhikode', airport: 'Calicut International' },
  { code: 'GOI', city: 'Goa (Dabolim)', airport: 'Dabolim International' },
  { code: 'GOX', city: 'Goa (Mopa)', airport: 'Manohar International' },
  { code: 'SXR', city: 'Srinagar', airport: 'Sheikh ul-Alam International' },
  { code: 'IXJ', city: 'Jammu', airport: 'Jammu Civil Enclave' },
  { code: 'VNS', city: 'Varanasi', airport: 'Lal Bahadur Shastri Intl' },
  { code: 'IXB', city: 'Bagdogra', airport: 'Bagdogra International' },
  { code: 'NAG', city: 'Nagpur', airport: 'Dr. Babasaheb Ambedkar Intl' },
  { code: 'IDR', city: 'Indore', airport: 'Devi Ahilya Bai Holkar' },
  { code: 'BHO', city: 'Bhopal', airport: 'Raja Bhoj Airport' },
  { code: 'STV', city: 'Surat', airport: 'Surat International' },
  { code: 'BDQ', city: 'Vadodara', airport: 'Vadodara Airport' },
  { code: 'HSR', city: 'Rajkot', airport: 'Rajkot International' },
  { code: 'UDR', city: 'Udaipur', airport: 'Maharana Pratap Airport' },
  { code: 'JDH', city: 'Jodhpur', airport: 'Jodhpur Airport' },
  { code: 'IXM', city: 'Madurai', airport: 'Madurai Airport' },
  { code: 'CJB', city: 'Coimbatore', airport: 'Coimbatore International' },
  { code: 'TRZ', city: 'Tiruchirappalli', airport: 'Tiruchirappalli Intl' },
  { code: 'IXE', city: 'Mangaluru', airport: 'Mangaluru International' },
  { code: 'CNN', city: 'Kannur', airport: 'Kannur International' },
  { code: 'RPR', city: 'Raipur', airport: 'Swami Vivekananda Airport' },
  { code: 'DED', city: 'Dehradun', airport: 'Jolly Grant Airport' },
  { code: 'IXL', city: 'Leh', airport: 'Kushok Bakula Rimpochee' },
  { code: 'IXZ', city: 'Port Blair', airport: 'Veer Savarkar International' },
  { code: 'IXA', city: 'Agartala', airport: 'Maharaja Bir Bikram' },
  { code: 'IMF', city: 'Imphal', airport: 'Bir Tikendrajit International' },
  { code: 'DBR', city: 'Darbhanga', airport: 'Darbhanga Airport' },
  { code: 'GAY', city: 'Gaya', airport: 'Gaya International' },
  { code: 'IXD', city: 'Prayagraj', airport: 'Prayagraj Airport' },
  { code: 'GOP', city: 'Gorakhpur', airport: 'Mahayogi Gorakhnath Airport' },
  { code: 'AYJ', city: 'Ayodhya', airport: 'Maharishi Valmiki Intl' },
  { code: 'IXU', city: 'Chhatrapati Sambhajinagar', airport: 'Aurangabad Airport' },
  { code: 'HBX', city: 'Hubballi', airport: 'Hubballi Airport' },
];

const AIRPORT_BY_CODE = Object.fromEntries(
  INDIAN_AIRPORTS.map((airport) => [airport.code, airport]),
);

export function formatAirportByCode(code, fallbackCity = '') {
  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode) return fallbackCity;
  const known = AIRPORT_BY_CODE[cleanCode];
  if (known) return `${known.city} (${known.code})`;
  return fallbackCity ? `${fallbackCity} (${cleanCode})` : cleanCode;
}

export function parseFlightNumberInput(rawInput) {
  const compact = String(rawInput || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

  const match = compact.match(/^([A-Z0-9]{2})(\d{1,4}[A-Z]?)$/);
  if (!match) {
    return {
      iata: compact,
      carrierCode: compact.slice(0, 2),
      digits: '',
      displayNumber: compact,
      airlineName: AIRLINE_CODES[compact.slice(0, 2)] || '',
      isComplete: false,
    };
  }

  const carrierCode = match[1];
  const digits = match[2];
  const airlineName = AIRLINE_CODES[carrierCode] || '';
  const displayNumber = `${carrierCode}-${digits}`;
  const isComplete = digits.length >= 2;

  return {
    iata: `${carrierCode}${digits}`,
    carrierCode,
    digits,
    displayNumber,
    airlineName,
    serviceLabel: airlineName ? `${airlineName} ${displayNumber}` : displayNumber,
    isComplete,
  };
}

export function searchAirports(query, limit = 6) {
  const q = String(query || '').trim().toLowerCase();
  if (q.length < 2) return [];

  const exactCode = [];
  const startsWith = [];
  const includes = [];

  for (const item of INDIAN_AIRPORTS) {
    const codeLower = item.code.toLowerCase();
    const cityLower = item.city.toLowerCase();
    const airportLower = item.airport.toLowerCase();

    if (codeLower === q) {
      exactCode.push(item);
    } else if (codeLower.startsWith(q) || cityLower.startsWith(q)) {
      startsWith.push(item);
    } else if (cityLower.includes(q) || airportLower.includes(q)) {
      includes.push(item);
    }
  }

  return [...exactCode, ...startsWith, ...includes].slice(0, limit).map((item) => ({
    code: item.code,
    name: item.city,
    sub: item.airport,
    label: `${item.city} (${item.code})`,
  }));
}

export async function fetchFlightSchedule(rawFlightNumber, journeyDate = '') {
  const parsed = parseFlightNumberInput(rawFlightNumber);
  if (!parsed.isComplete) return null;

  try {
    const { data: cached } = await supabase
      .from('flight_routes')
      .select('*')
      .eq('flight_iata', parsed.iata)
      .maybeSingle();

    if (cached && (cached.origin_code || cached.destination_code)) {
      return {
        flightIata: cached.flight_iata,
        airlineName: cached.airline_name || parsed.airlineName,
        from: formatAirportByCode(cached.origin_code, cached.origin_name),
        to: formatAirportByCode(cached.destination_code, cached.destination_name),
        departureTime: cached.departure_time || '',
        arrivalTime: cached.arrival_time || '',
      };
    }

    const { data: fnData, error: fnError } = await supabase.functions.invoke(
      'flight-route',
      {
        body: {
          flightNumber: parsed.iata,
          journeyDate,
        },
      },
    );

    if (fnError || !fnData?.ok || !fnData.flight) {
      return null;
    }

    const f = fnData.flight;
    return {
      flightIata: f.flight_iata,
      airlineName: f.airline_name || parsed.airlineName,
      from: formatAirportByCode(f.origin_code, f.origin_name),
      to: formatAirportByCode(f.destination_code, f.destination_name),
      departureTime: f.departure_time || '',
      arrivalTime: f.arrival_time || '',
    };
  } catch {
    return null;
  }
}
