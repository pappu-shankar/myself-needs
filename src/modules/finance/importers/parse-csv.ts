/**
 * Bank statement CSV parser. Isomorphic — runs client-side so financial data
 * never leaves the user's device.
 *
 * Reuses the health module's RFC 4180 CSV reader (isomorphic, no server deps)
 * and builds a finance-specific pipeline on top: format detection, date/amount
 * parsing, description normalization, dedup key generation, and balance
 * reconciliation.
 */
import { parseCsv, sniffDelimiter, firstLine, normalizeHeader } from "@/lib/csv";
import { suggestMapping } from "./detect";
import { parseDate, detectDateFormat } from "./date-parser";
import { parseAmount } from "./amount-parser";
import type { ImportCandidate, StatementParseResult, ColumnMapping } from "./types";

/* ------------------------------------------------------------------ warning collector */

/**
 * Collects human-readable warnings, capping the list so a bad file can't flood
 * the UI. Same pattern as the health importer's WarningCollector, inlined to
 * avoid importing the health module's non-isomorphic shared.ts barrel.
 */
class WarningCollector {
  readonly list: string[] = [];
  private extra = 0;
  constructor(private readonly cap = 25) {}
  add(message: string): void {
    if (this.list.length < this.cap) this.list.push(message);
    else this.extra++;
  }
  result(): string[] {
    return this.extra > 0 ? [...this.list, `...and ${this.extra} more warnings.`] : [...this.list];
  }
}

/* ------------------------------------------------------------------ description normalization */

/**
 * Prefixes stripped from descriptions for matching. The raw description is
 * kept for display; the normalized form is for dedup and category matching.
 */
const STRIP_PREFIXES = [
  /^UPI[-/]\s*/i,
  /^NEFT[-/]\s*/i,
  /^IMPS[-/]\s*/i,
  /^RTGS[-/]\s*/i,
  /^ATM[-/]?\s*/i,
  /^POS[-/]?\s*/i,
  /^ECS[-/]?\s*/i,
  /^ACH[-/]?\s*/i,
  /^SI[-/]\s*/i,
  /^BIL[-/]\s*/i,
  /^NFS[-/]\s*/i,
  /^MB[-/]\s*/i,
  /^IB[-/]\s*/i,
  /^NET\s*BANKING[-/]?\s*/i,
  /^MOBILE\s*BANKING[-/]?\s*/i,
  /^BY\s+TRANSFER[-/]?\s*/i,
  /^TO\s+TRANSFER[-/]?\s*/i,
  /^TRANSFER\s+TO[-/]?\s*/i,
  /^TRANSFER\s+FROM[-/]?\s*/i,
];

/** Lowercase, collapse whitespace, strip transaction-type prefixes. */
export function normalizeDescription(raw: string): string {
  let s = raw.toLowerCase().replace(/\s+/g, " ").trim();
  for (const prefix of STRIP_PREFIXES) {
    s = s.replace(prefix, "");
  }
  return s.trim();
}

/* ------------------------------------------------------------------ dedup key */

/**
 * Simple string hash (djb2). Not cryptographic — just needs to be
 * deterministic and distribute well for dedup.
 */
function djb2(s: string): number {
  let hash = 5381;
  for (let i = 0; i < s.length; i++) {
    hash = ((hash << 5) + hash + s.charCodeAt(i)) | 0;
  }
  return hash >>> 0; // unsigned
}

/**
 * Deterministic dedup key from the transaction's identity fields. Two imports
 * of the same file produce the same keys, allowing the server to skip
 * already-imported rows.
 */
export function computeDedupKey(
  accountId: string,
  date: string,
  signedAmountMinor: number,
  normalizedDesc: string,
  externalRef: string | null,
  occurrenceIndex: number,
): string {
  const input = [
    accountId,
    date,
    signedAmountMinor,
    normalizedDesc,
    externalRef ?? "",
    occurrenceIndex,
  ].join("|");
  return djb2(input).toString(36);
}

/* ------------------------------------------------------------------ header detection */

/**
 * Find the header row in a parsed CSV. Some bank CSVs have metadata lines
 * before the actual header (account number, statement period, etc.). We look
 * for the first row that has enough non-empty cells and whose cells look like
 * column headers (letters, not just numbers).
 */
function findHeaderRow(rows: string[][]): number {
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const row = rows[i];
    const nonEmpty = row.filter((c) => c.trim() !== "");
    // A header needs at least 3 non-empty cells
    if (nonEmpty.length < 3) continue;
    // At least half the non-empty cells should contain letters (not pure numbers)
    const withLetters = nonEmpty.filter((c) => /[a-zA-Z]/.test(c));
    if (withLetters.length >= nonEmpty.length / 2) return i;
  }
  return 0; // fallback to first row
}

/* ------------------------------------------------------------------ column index lookup */

function columnIndex(headers: string[], columnName: string): number {
  // Try exact match first
  const exact = headers.indexOf(columnName);
  if (exact >= 0) return exact;
  // Try normalized match
  const normalized = normalizeHeader(columnName);
  for (let i = 0; i < headers.length; i++) {
    if (normalizeHeader(headers[i]) === normalized) return i;
  }
  return -1;
}

function cellAt(row: string[], headers: string[], columnName: string | undefined): string {
  if (!columnName) return "";
  const idx = columnIndex(headers, columnName);
  return idx >= 0 ? (row[idx] ?? "").trim() : "";
}

/* ------------------------------------------------------------------ balance reconciliation */

function reconcileBalances(
  candidates: ImportCandidate[],
  openingBalanceMinor: number | null,
  closingBalanceMinor: number | null,
): boolean | null {
  if (openingBalanceMinor === null || closingBalanceMinor === null) return null;
  if (candidates.length === 0) return null;

  const totalFlow = candidates.reduce((sum, c) => sum + c.signedAmountMinor, 0);
  const expectedClosing = openingBalanceMinor + totalFlow;

  // Allow 1 minor unit tolerance for rounding
  return Math.abs(expectedClosing - closingBalanceMinor) <= 1;
}

/* ------------------------------------------------------------------ row filtering */

/**
 * Detect summary/total rows at the end of a statement. These often have
 * text like "Total", "Grand Total", "Opening Balance", etc.
 */
function isSummaryRow(row: string[]): boolean {
  const joined = row.join(" ").toLowerCase();
  return /\b(total|grand total|opening balance|closing balance|statement summary|page total)\b/.test(
    joined,
  );
}

/** A row is blank if all cells are empty or whitespace. */
function isBlankRow(row: string[]): boolean {
  return row.every((c) => c.trim() === "");
}

/* ------------------------------------------------------------------ main parser */

/**
 * Parse a bank statement CSV file into normalized transaction candidates.
 *
 * @param text       Raw CSV text content
 * @param accountCurrency  Currency pinned at the account level (e.g. "INR")
 * @param userMapping  Optional user-provided column mapping override
 * @param accountId  Account ID for dedup key generation (defaults to "0")
 */
export function parseStatement(
  text: string,
  accountCurrency: string,
  userMapping?: ColumnMapping,
  accountId?: string,
): StatementParseResult {
  const warnings = new WarningCollector();
  const aid = accountId ?? "0";

  // Parse the raw CSV
  const delimiter = sniffDelimiter(firstLine(text));
  const allRows = parseCsv(text, delimiter);

  if (allRows.length < 2) {
    return emptyResult(accountCurrency, warnings, "File has no data rows.");
  }

  // Find the header row (some banks have metadata before headers)
  const headerRowIdx = findHeaderRow(allRows);
  const headers = allRows[headerRowIdx];

  // Determine column mapping
  const {
    layout,
    mapping: detectedMapping,
    needsUserMapping,
  } = userMapping
    ? { layout: null, mapping: userMapping, needsUserMapping: false }
    : suggestMapping(headers);

  const mapping = userMapping ?? detectedMapping;
  if (!mapping || needsUserMapping) {
    return emptyResult(
      accountCurrency,
      warnings,
      "Could not auto-detect column mapping. Please map columns manually.",
      headers,
    );
  }

  // Determine date format
  const skipRows = layout?.skipRows ?? 0;
  const dataStartIdx = headerRowIdx + 1 + skipRows;
  const dataRows = allRows.slice(dataStartIdx);

  // Collect date samples for format detection
  const dateSamples: string[] = [];
  for (const row of dataRows.slice(0, 10)) {
    const dateCell = cellAt(row, headers, mapping.date);
    if (dateCell) dateSamples.push(dateCell);
  }

  const dateFormat = layout?.dateFormat ?? detectDateFormat(dateSamples);
  const institutionName = layout?.name ?? null;
  const parserUsed = layout
    ? `known:${layout.name}`
    : mapping === userMapping
      ? "user-mapped"
      : "auto-mapped";

  // Parse data rows
  const candidates: ImportCandidate[] = [];
  /** Track (date, amount, normalizedDesc) occurrences for the occurrence index. */
  const occurrenceMap = new Map<string, number>();
  let firstBalance: number | null = null;
  let lastBalance: number | null = null;

  for (let i = 0; i < dataRows.length; i++) {
    const row = dataRows[i];
    const rowNum = dataStartIdx + i + 1; // 1-based line number

    if (isBlankRow(row)) continue;
    if (isSummaryRow(row)) {
      warnings.add(`Row ${rowNum}: looks like a summary row, skipped.`);
      continue;
    }

    // Date
    const rawDate = cellAt(row, headers, mapping.date);
    if (!rawDate) {
      warnings.add(`Row ${rowNum}: empty date, skipped.`);
      continue;
    }
    const date = parseDate(rawDate, dateFormat);
    if (!date) {
      warnings.add(`Row ${rowNum}: could not parse date "${rawDate}", skipped.`);
      continue;
    }

    // Description
    const rawDesc = cellAt(row, headers, mapping.description);
    if (!rawDesc) {
      warnings.add(`Row ${rowNum}: empty description, skipped.`);
      continue;
    }

    // Amount
    let signedAmountMinor: number | null = null;

    if (mapping.amount) {
      // Single signed amount column
      const rawAmount = cellAt(row, headers, mapping.amount);
      signedAmountMinor = parseAmount(rawAmount, accountCurrency);
    } else if (mapping.debit || mapping.credit) {
      // Separate debit/credit columns
      const rawDebit = mapping.debit ? cellAt(row, headers, mapping.debit) : "";
      const rawCredit = mapping.credit ? cellAt(row, headers, mapping.credit) : "";

      const debitMinor = rawDebit ? parseAmount(rawDebit, accountCurrency) : null;
      const creditMinor = rawCredit ? parseAmount(rawCredit, accountCurrency) : null;

      if (debitMinor !== null && debitMinor !== 0) {
        // Debit = money out = negative
        signedAmountMinor = -Math.abs(debitMinor);
      } else if (creditMinor !== null && creditMinor !== 0) {
        // Credit = money in = positive
        signedAmountMinor = Math.abs(creditMinor);
      } else if (debitMinor === 0 && creditMinor === 0) {
        // Both zero — skip
        warnings.add(`Row ${rowNum}: both debit and credit are zero, skipped.`);
        continue;
      }
    }

    if (signedAmountMinor === null) {
      warnings.add(`Row ${rowNum}: could not parse amount, skipped.`);
      continue;
    }

    // Balance (optional)
    let balanceMinor: number | null = null;
    if (mapping.balance) {
      const rawBalance = cellAt(row, headers, mapping.balance);
      if (rawBalance) {
        balanceMinor = parseAmount(rawBalance, accountCurrency);
        if (balanceMinor !== null) {
          if (firstBalance === null) firstBalance = balanceMinor;
          lastBalance = balanceMinor;
        }
      }
    }

    // Reference (optional)
    const rawRef = mapping.reference ? cellAt(row, headers, mapping.reference) : null;
    const externalRef = rawRef && rawRef.trim() ? rawRef.trim() : null;

    // Normalization & dedup
    const normalizedDesc = normalizeDescription(rawDesc);
    const occKey = `${date}|${signedAmountMinor}|${normalizedDesc}`;
    const occIdx = occurrenceMap.get(occKey) ?? 0;
    occurrenceMap.set(occKey, occIdx + 1);

    const dedupKey = computeDedupKey(
      aid,
      date,
      signedAmountMinor,
      normalizedDesc,
      externalRef,
      occIdx,
    );

    candidates.push({
      dedupKey,
      rowNumber: i + 1,
      date,
      description: rawDesc,
      normalizedDescription: normalizedDesc,
      signedAmountMinor,
      externalRef,
      balanceMinor,
      occurrenceIndex: occIdx,
    });
  }

  if (candidates.length === 0) {
    warnings.add("No valid transactions were found in the file.");
  }

  // Detect opening/closing balance
  // Opening balance: balance of the first row minus that row's transaction amount
  let openingBalanceMinor: number | null = null;
  let closingBalanceMinor: number | null = null;

  if (candidates.length > 0 && firstBalance !== null && lastBalance !== null) {
    const firstCandidate = candidates[0];
    if (firstCandidate.balanceMinor !== null) {
      openingBalanceMinor = firstCandidate.balanceMinor - firstCandidate.signedAmountMinor;
    }
    closingBalanceMinor = lastBalance;
  }

  // Period
  const periodStart = candidates.length > 0 ? candidates[0].date : null;
  const periodEnd = candidates.length > 0 ? candidates[candidates.length - 1].date : null;

  // Reconciliation
  const reconciles = reconcileBalances(candidates, openingBalanceMinor, closingBalanceMinor);

  return {
    format: "csv",
    parserUsed,
    institutionName,
    headers,
    columnMapping: mapping,
    dateFormat,
    currency: accountCurrency,
    openingBalanceMinor,
    closingBalanceMinor,
    periodStart,
    periodEnd,
    candidates,
    warnings: warnings.result(),
    reconciles,
  };
}

/* ------------------------------------------------------------------ helpers */

function emptyResult(
  currency: string,
  warnings: WarningCollector,
  errorMessage: string,
  headers?: string[],
): StatementParseResult {
  warnings.add(errorMessage);
  return {
    format: "csv",
    parserUsed: "none",
    institutionName: null,
    headers: headers ?? [],
    columnMapping: { date: "", description: "" },
    dateFormat: "auto",
    currency,
    openingBalanceMinor: null,
    closingBalanceMinor: null,
    periodStart: null,
    periodEnd: null,
    candidates: [],
    warnings: warnings.result(),
    reconciles: null,
  };
}
