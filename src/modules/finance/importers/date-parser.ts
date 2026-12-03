/**
 * Multi-format date parser for bank statement imports. Isomorphic.
 *
 * Bank statements use wildly inconsistent date formats. This parser handles
 * the common ones and auto-detects the format from a sample of date strings.
 */

const MONTHS: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

export const DATE_FORMATS = [
  "YYYY-MM-DD",
  "DD/MM/YYYY",
  "MM/DD/YYYY",
  "DD-MM-YYYY",
  "DD/MM/YY",
  "DD MMM YYYY",
  "DD-MMM-YYYY",
  "DD MMM YY",
  "YYYY/MM/DD",
] as const;

export type DateFormat = (typeof DATE_FORMATS)[number];

const pad = (n: number): string => String(n).padStart(2, "0");

/** Validates that year/month/day form a real calendar date and returns YYYY-MM-DD. */
function realDate(y: number, m: number, d: number): string | null {
  if (y < 1900 || y > 2099 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return `${y}-${pad(m)}-${pad(d)}`;
}

/** Expand 2-digit year: 00-49 -> 2000-2049, 50-99 -> 1950-1999. */
function fullYear(yy: number): number {
  return yy < 50 ? 2000 + yy : 1900 + yy;
}

/** Parse a month abbreviation like "Jan", "JAN", "jan" -> 1..12 or null. */
function parseMonthAbbr(s: string): number | null {
  return MONTHS[s.toLowerCase().slice(0, 3)] ?? null;
}

/** Parse a date string in a known format, returning YYYY-MM-DD or null. */
export function parseDate(value: string, format: string): string | null {
  const v = value.trim();
  if (!v) return null;

  switch (format) {
    case "YYYY-MM-DD": {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
      return m ? realDate(+m[1], +m[2], +m[3]) : null;
    }
    case "DD/MM/YYYY": {
      const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v);
      return m ? realDate(+m[3], +m[2], +m[1]) : null;
    }
    case "MM/DD/YYYY": {
      const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v);
      return m ? realDate(+m[3], +m[1], +m[2]) : null;
    }
    case "DD-MM-YYYY": {
      const m = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(v);
      return m ? realDate(+m[3], +m[2], +m[1]) : null;
    }
    case "DD/MM/YY": {
      const m = /^(\d{1,2})\/(\d{1,2})\/(\d{2})$/.exec(v);
      return m ? realDate(fullYear(+m[3]), +m[2], +m[1]) : null;
    }
    case "DD MMM YYYY": {
      const m = /^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})$/.exec(v);
      if (!m) return null;
      const month = parseMonthAbbr(m[2]);
      return month ? realDate(+m[3], month, +m[1]) : null;
    }
    case "DD-MMM-YYYY": {
      const m = /^(\d{1,2})-([A-Za-z]{3,9})-(\d{4})$/.exec(v);
      if (!m) return null;
      const month = parseMonthAbbr(m[2]);
      return month ? realDate(+m[3], month, +m[1]) : null;
    }
    case "DD MMM YY": {
      const m = /^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{2})$/.exec(v);
      if (!m) return null;
      const month = parseMonthAbbr(m[2]);
      return month ? realDate(fullYear(+m[3]), month, +m[1]) : null;
    }
    case "YYYY/MM/DD": {
      const m = /^(\d{4})\/(\d{2})\/(\d{2})$/.exec(v);
      return m ? realDate(+m[1], +m[2], +m[3]) : null;
    }
    case "auto":
      return parseDateAuto(v);
    default:
      return null;
  }
}

/**
 * Auto-parse: try all formats. Prefers unambiguous ones first (ISO, named
 * months, 2-digit year), then slash/dash formats where DD/MM is tried first
 * (Indian/UK bias — correct for this app's primary user base).
 */
function parseDateAuto(value: string): string | null {
  // ISO
  let result = parseDate(value, "YYYY-MM-DD");
  if (result) return result;

  // Named months (unambiguous)
  result = parseDate(value, "DD MMM YYYY");
  if (result) return result;
  result = parseDate(value, "DD-MMM-YYYY");
  if (result) return result;
  result = parseDate(value, "DD MMM YY");
  if (result) return result;

  // YYYY/MM/DD (unambiguous)
  result = parseDate(value, "YYYY/MM/DD");
  if (result) return result;

  // DD/MM/YY
  result = parseDate(value, "DD/MM/YY");
  if (result) return result;

  // DD/MM/YYYY (Indian/UK preference)
  result = parseDate(value, "DD/MM/YYYY");
  if (result) return result;

  // DD-MM-YYYY
  result = parseDate(value, "DD-MM-YYYY");
  if (result) return result;

  // MM/DD/YYYY as last resort
  result = parseDate(value, "MM/DD/YYYY");
  if (result) return result;

  return null;
}

/**
 * Detect the date format from a sample of date strings. Uses disambiguation:
 * if any sample has the first number > 12, it must be a day (DD/MM format);
 * if any has the second number > 12, it must be DD (so it's MM/DD).
 */
export function detectDateFormat(samples: string[]): string {
  const cleaned = samples.map((s) => s.trim()).filter(Boolean);
  if (cleaned.length === 0) return "auto";

  // Check for named months — unambiguous
  if (cleaned.some((s) => /[A-Za-z]{3}/.test(s))) {
    // Determine which named-month format
    if (cleaned.some((s) => /^\d{1,2}\s+[A-Za-z]+\s+\d{4}$/.test(s))) return "DD MMM YYYY";
    if (cleaned.some((s) => /^\d{1,2}-[A-Za-z]+-\d{4}$/.test(s))) return "DD-MMM-YYYY";
    if (cleaned.some((s) => /^\d{1,2}\s+[A-Za-z]+\s+\d{2}$/.test(s))) return "DD MMM YY";
    return "DD MMM YYYY"; // best guess for named months
  }

  // Check ISO format
  if (cleaned.some((s) => /^\d{4}-\d{2}-\d{2}$/.test(s))) return "YYYY-MM-DD";

  // Check YYYY/MM/DD
  if (cleaned.some((s) => /^\d{4}\/\d{2}\/\d{2}$/.test(s))) return "YYYY/MM/DD";

  // Check 2-digit year
  if (cleaned.some((s) => /^\d{1,2}\/\d{1,2}\/\d{2}$/.test(s))) return "DD/MM/YY";

  // Slash-separated with 4-digit year: disambiguate DD/MM vs MM/DD
  const slashDates = cleaned.filter((s) => /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s));
  if (slashDates.length > 0) {
    const parts = slashDates.map((s) => s.split("/").map(Number));
    // If first field ever > 12 -> it's a day -> DD/MM/YYYY
    if (parts.some(([a]) => a > 12)) return "DD/MM/YYYY";
    // If second field ever > 12 -> it's a day -> MM/DD/YYYY
    if (parts.some(([, b]) => b > 12)) return "MM/DD/YYYY";
    // Ambiguous — default to DD/MM/YYYY (Indian/UK)
    return "DD/MM/YYYY";
  }

  // Dash-separated with 4-digit year
  const dashDates = cleaned.filter((s) => /^\d{1,2}-\d{1,2}-\d{4}$/.test(s));
  if (dashDates.length > 0) return "DD-MM-YYYY";

  return "auto";
}
