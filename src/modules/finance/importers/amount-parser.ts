/**
 * Amount parser for bank statement imports. Isomorphic.
 *
 * Handles Indian grouping (1,23,456.78), Western grouping (1,234,567.89),
 * European format (1.234.567,89), negative signs, parentheses, CR/DR
 * suffixes, and currency symbols.
 */

/** Currency symbols to strip before parsing. */
const CURRENCY_SYMBOLS = /^[\s₹$£€¥]+|[\s₹$£€¥]+$/g;

/**
 * Parse an amount string into minor currency units (paise for INR, cents for USD).
 *
 * The `currencyHint` drives the decimal separator guess when detection is
 * ambiguous and determines the minor-unit exponent (2 for INR/USD, 0 for JPY,
 * 3 for KWD). When omitted, 2-decimal is assumed.
 */
export function parseAmount(value: string, currencyHint?: string): number | null {
  let v = value.trim();
  if (!v || v === "-" || v === "--") return null;

  // Detect DR/CR suffix before stripping
  let sign = 1;
  const drCrMatch = /\s*(DR|CR|Dr|Cr|dr|cr)\s*\.?\s*$/i.exec(v);
  if (drCrMatch) {
    const suffix = drCrMatch[1].toUpperCase();
    if (suffix === "DR") sign = -1;
    // CR = positive (credit)
    v = v.slice(0, drCrMatch.index).trim();
  }

  // Strip currency symbols
  v = v.replace(CURRENCY_SYMBOLS, "").trim();

  // Detect parenthesized negatives: (1,234.56)
  const parenMatch = /^\((.+)\)$/.exec(v);
  if (parenMatch) {
    sign = -1;
    v = parenMatch[1].trim();
  }

  // Detect leading negative
  if (v.startsWith("-")) {
    sign = -sign; // flip: if already -1 from DR, double negative = positive (unlikely but safe)
    v = v.slice(1).trim();
  }
  // Detect trailing negative
  if (v.endsWith("-")) {
    sign = -sign;
    v = v.slice(0, -1).trim();
  }

  if (!v) return null;

  // Determine decimal separator
  const decSep = detectDecimalSeparatorSingle(v, currencyHint);
  let major: number;

  if (decSep === ",") {
    // European: thousands separator is ".", decimal is ","
    const cleaned = v.replace(/\./g, "").replace(",", ".");
    major = Number(cleaned);
  } else {
    // Standard: thousands separator is ",", decimal is "."
    const cleaned = v.replace(/,/g, "");
    major = Number(cleaned);
  }

  if (!Number.isFinite(major)) return null;

  const exponent = minorExponent(currencyHint);
  return sign * Math.round(major * 10 ** exponent);
}

/**
 * Detect the decimal separator from a single value string.
 *
 * Heuristics:
 * 1. If the string has both "," and "." — the LAST one is the decimal separator
 *    (unless it groups 3+ digits uniformly, in which case it's a thousands sep).
 * 2. Indian grouping: 1,23,456.78 — commas at irregular positions, "." is decimal.
 * 3. European: 1.234.567,89 — "." groups, "," is decimal.
 * 4. If only one type of separator and it's followed by exactly 2 digits at end:
 *    likely the decimal separator.
 * 5. Currency hint: EUR uses "," as decimal.
 */
function detectDecimalSeparatorSingle(value: string, currencyHint?: string): "." | "," {
  const hasComma = value.includes(",");
  const hasDot = value.includes(".");

  if (hasComma && hasDot) {
    const lastComma = value.lastIndexOf(",");
    const lastDot = value.lastIndexOf(".");
    // The last separator is the decimal separator
    return lastComma > lastDot ? "," : ".";
  }

  if (hasComma && !hasDot) {
    // Only commas: could be thousands grouping or European decimal
    const afterLastComma = value.slice(value.lastIndexOf(",") + 1);
    // If exactly 2 digits after the last comma, it's a decimal separator
    // (e.g., "1234,56" — European)
    // If exactly 3 digits, it's ambiguous — could be thousands
    if (/^\d{1,2}$/.test(afterLastComma)) return ",";
    // Multiple commas = thousands grouping (1,23,456 or 1,234,567)
    if ((value.match(/,/g) ?? []).length > 1) return ".";
    // Single comma with 3 digits after: thousands grouping by default
    // unless currency hint says European
    if (/^\d{3}$/.test(afterLastComma)) {
      if (currencyHint === "EUR") return ",";
      return "."; // assume thousands grouping
    }
    return ",";
  }

  if (hasDot && !hasComma) {
    // Only dots: could be European thousands grouping or decimal
    const afterLastDot = value.slice(value.lastIndexOf(".") + 1);
    // If exactly 2 digits after the last dot: decimal
    if (/^\d{1,2}$/.test(afterLastDot)) return ".";
    // Multiple dots = European thousands grouping (1.234.567)
    if ((value.match(/\./g) ?? []).length > 1) return ",";
    // Single dot with 3 digits after: probably decimal (123.456 = 123.456 not 123,456)
    // unless currency hint says European
    if (/^\d{3}$/.test(afterLastDot)) {
      if (currencyHint === "EUR") return ",";
      return ".";
    }
    return ".";
  }

  // No separators at all
  return ".";
}

/**
 * Detect the decimal separator from a batch of amount strings.
 * More reliable than single-value detection because patterns emerge.
 */
export function detectDecimalSeparator(samples: string[]): "." | "," {
  const cleaned = samples
    .map((s) =>
      s
        .trim()
        .replace(CURRENCY_SYMBOLS, "")
        .replace(/^\(/, "")
        .replace(/\)$/, "")
        .replace(/^-/, "")
        .replace(/-$/, "")
        .replace(/\s*(DR|CR|Dr|Cr)\s*\.?\s*$/i, "")
        .trim(),
    )
    .filter(Boolean);

  if (cleaned.length === 0) return ".";

  // If any value has both "," and ".", the last one in each is the decimal
  const bothSeps = cleaned.filter((s) => s.includes(",") && s.includes("."));
  if (bothSeps.length > 0) {
    // Count which separator comes last more often
    let dotLast = 0;
    let commaLast = 0;
    for (const s of bothSeps) {
      if (s.lastIndexOf(".") > s.lastIndexOf(",")) dotLast++;
      else commaLast++;
    }
    return dotLast >= commaLast ? "." : ",";
  }

  // Check for values with only commas where digits after last comma != 3
  // (i.e., the comma is a decimal separator)
  const commaOnly = cleaned.filter((s) => s.includes(",") && !s.includes("."));
  for (const s of commaOnly) {
    const after = s.slice(s.lastIndexOf(",") + 1);
    if (/^\d{1,2}$/.test(after)) return ",";
  }

  // Default to "." (Indian/US/UK convention)
  return ".";
}

/**
 * Minor-unit exponent for a currency. Uses a small lookup for known
 * zero- and three-decimal currencies; defaults to 2.
 */
function minorExponent(currency?: string): number {
  if (!currency) return 2;
  const c = currency.toUpperCase();
  // 0-decimal currencies
  if (["JPY", "KRW", "VND", "CLP", "ISK", "HUF", "UGX", "RWF"].includes(c)) return 0;
  // 3-decimal currencies
  if (["KWD", "BHD", "OMR"].includes(c)) return 3;
  return 2;
}
