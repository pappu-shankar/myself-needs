/**
 * Types for the bank statement CSV parser. Isomorphic — used both client-side
 * (where parsing happens, so financial data never leaves the device) and
 * server-side (where candidates are matched and inserted).
 */

/** A single candidate transaction parsed from a bank statement. */
export interface ImportCandidate {
  /** Stable row identifier within one parsed file. Duplicate matching uses `identity.ts`, not this. */
  dedupKey: string;
  /** Original row number in the source file (1-based, excluding header). */
  rowNumber: number;
  /** Transaction date as YYYY-MM-DD. */
  date: string;
  /** Raw description/narration from the statement. */
  description: string;
  /** Normalized description (lowercased, whitespace-collapsed, common prefixes stripped). */
  normalizedDescription: string;
  /** Amount in minor currency units, SIGNED: negative = money out (debit), positive = money in (credit). */
  signedAmountMinor: number;
  /** Institution's own reference/ID for this transaction, if present. */
  externalRef: string | null;
  /** Running balance after this transaction (minor units), if present in statement. */
  balanceMinor: number | null;
  /** Occurrence index: when multiple rows share the same (date, amount, description), this distinguishes them (0-based). */
  occurrenceIndex: number;
}

/** Result of parsing a bank statement file. */
export interface StatementParseResult {
  /** Detected or user-selected file format. */
  format: "csv" | "pdf";
  /** Which parser/layout was used. */
  parserUsed: string;
  /** Detected institution name, if matched by header signature. */
  institutionName: string | null;
  /** The header row as found. */
  headers: string[];
  /** Column mapping used. */
  columnMapping: ColumnMapping;
  /** Detected date format. */
  dateFormat: string;
  /** Currency detected or assumed. */
  currency: string;
  /** Opening balance if detected (minor units). */
  openingBalanceMinor: number | null;
  /** Closing balance if detected (minor units). */
  closingBalanceMinor: number | null;
  /** Period start detected from data. */
  periodStart: string | null;
  /** Period end detected from data. */
  periodEnd: string | null;
  /** The parsed candidates. */
  candidates: ImportCandidate[];
  /** Warnings (capped at 25). */
  warnings: string[];
  /** Whether the amounts reconcile to the stated opening/closing balance. */
  reconciles: boolean | null;
}

/** How CSV columns map to transaction fields. */
export interface ColumnMapping {
  date: string;
  description: string;
  amount?: string;
  debit?: string;
  credit?: string;
  balance?: string;
  reference?: string;
}

/** A known institution's CSV layout. */
export interface InstitutionLayout {
  name: string;
  /** Header patterns that identify this institution. Each is a set of normalized header names that must all be present. */
  headerSignatures: string[][];
  mapping: ColumnMapping;
  dateFormat: string;
  /** Number of header rows to skip (some banks have multi-line headers). */
  skipRows?: number;
  /** Currency this institution typically uses. */
  defaultCurrency?: string;
}
