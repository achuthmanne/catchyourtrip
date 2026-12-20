const MONTHS = {
  jan: '01',
  january: '01',
  feb: '02',
  february: '02',
  mar: '03',
  march: '03',
  apr: '04',
  april: '04',
  may: '05',
  jun: '06',
  june: '06',
  jul: '07',
  july: '07',
  aug: '08',
  august: '08',
  sep: '09',
  sept: '09',
  september: '09',
  oct: '10',
  october: '10',
  nov: '11',
  november: '11',
  dec: '12',
  december: '12',
};

function detectMode(text) {
  const lower = text.toLowerCase();
  if (/\b(flight|indigo|air india|vistara|spicejet|akasa|pnr|airport)\b/.test(lower)) {
    return 'flight';
  }
  if (/\b(bus|volvo|sleeper coach|redbus|zingbus|intr ?city|travels)\b/.test(lower)) {
    return 'bus';
  }
  return 'train';
}

function extractDate(text) {
  const isoMatch = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (isoMatch) return isoMatch[1];

  const namedMatch = text.match(
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:[,\s]+(20\d{2}))?\b/i,
  );

  if (namedMatch) {
    const day = namedMatch[1].padStart(2, '0');
    const month = MONTHS[namedMatch[2].toLowerCase()] || '12';
    const year = namedMatch[3] || String(new Date().getFullYear());
    return `${year}-${month}-${day}`;
  }

  return '';
}

function extractPhone(text) {
  const cleaned = text.replace(/[^\d+]/g, ' ');
  const match = cleaned.match(/(?:\+?91[\s-]?)?([6-9]\d{9})\b/);
  return match ? match[1] : '';
}

function extractRoute(text) {
  const fromMatch = text.match(/from\s*[:\-–]\s*([^\n\r]+)/i);
  const toMatch = text.match(/to\s*[:\-–]\s*([^\n\r]+)/i);

  if (fromMatch && toMatch) {
    return {
      from: fromMatch[1].trim(),
      to: toMatch[1].trim(),
    };
  }

  const inlineMatch = text.match(
    /\b([A-Za-z][A-Za-z\s.]{1,24}?)\s+(?:to|->|–|—)\s+([A-Za-z][A-Za-z\s.()]{1,30}?)(?=\n|,|\||$)/i,
  );

  if (inlineMatch) {
    return {
      from: inlineMatch[1].trim(),
      to: inlineMatch[2].trim(),
    };
  }

  return { from: '', to: '' };
}

function extractServiceName(text, mode) {
  const trainLine = text.match(
    /(?:train(?:\s*no)?|flight|bus)\s*[:\-–]\s*([^\n\r]+)/i,
  );
  if (trainLine) {
    return trainLine[1].trim();
  }

  if (mode === 'train') {
    const fiveDigit = text.match(/\b(\d{5})\s*[–—-]?\s*([A-Za-z][A-Za-z\s–—-]{3,35})?/);
    if (fiveDigit) {
      return fiveDigit[2]
        ? `${fiveDigit[1]} – ${fiveDigit[2].trim()}`
        : fiveDigit[1];
    }
  }

  return '';
}

function extractClassAndSeat(text) {
  const lineMatch = text.match(
    /(?:class(?:\s*&\s*seat)?|seat|coach|berth)\s*[:\-–]\s*([^\n\r]+)/i,
  );
  if (lineMatch) {
    return lineMatch[1].trim();
  }

  const quickMatch = text.match(
    /\b(1st ac|2nd ac|3rd ac|3a|2a|1a|3e|cc|sl|sleeper(?:\s*\(sl\))?|economy|semi-sleeper|ac sleeper)(?:\s*\([^)]+\))?/i,
  );
  return quickMatch ? quickMatch[0].trim() : '';
}

function extractStatus(text) {
  const statusLine = text.match(/(?:current\s*)?status\s*[:\-–]\s*([^\n\r]+)/i);
  if (statusLine) {
    const val = statusLine[1].trim();
    if (/rac/i.test(val)) return val.toUpperCase();
    if (/wl|wait/i.test(val)) return val.toUpperCase();
    return 'Confirmed';
  }

  const racMatch = text.match(/\b(rac\s*\d+)\b/i);
  if (racMatch) return racMatch[1].toUpperCase();

  if (/\bconfirmed|cnf\b/i.test(text)) return 'Confirmed';
  return 'Confirmed';
}

function extractPrice(text) {
  const numMatch = text.match(/(?:₹|rs\.?|inr|price\s*[:\-–]\s*₹?)\s*(\d{3,5})/i);
  const originalOnly = /original\s*(?:ticket\s*)?price|no\s*extra/i.test(text);
  return {
    price: numMatch ? numMatch[1] : '',
    originalPriceOnly: originalOnly,
  };
}

function extractTrainNumber(text) {
  const match = text.match(/\b(\d{5})\b/);
  return match ? match[1] : '';
}

export function parseWhatsAppTicket(rawText) {
  if (!rawText || !rawText.trim()) {
    return null;
  }

  const mode = detectMode(rawText);
  const route = extractRoute(rawText);
  const date = extractDate(rawText);
  const phone = extractPhone(rawText);
  const trainNumber = mode === 'train' ? extractTrainNumber(rawText) : '';
  const serviceName = extractServiceName(rawText, mode);
  const seatClass = extractClassAndSeat(rawText);
  const status = extractStatus(rawText);
  const { price, originalPriceOnly } = extractPrice(rawText);

  return {
    mode,
    trainNumber,
    serviceName,
    from: route.from,
    to: route.to,
    date,
    seatClass,
    status,
    price,
    originalPriceOnly,
    phone,
  };
}
