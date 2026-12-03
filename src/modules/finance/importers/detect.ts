/**
 * CSV format detection for bank statements. Matches headers against known
 * Indian bank layouts, then falls back to auto-mapping by common column names.
 * Isomorphic.
 */
import { normalizeHeader } from "@/lib/csv";
import type { ColumnMapping, InstitutionLayout } from "./types";

/* ------------------------------------------------------------------ known layouts */

const KNOWN_LAYOUTS: InstitutionLayout[] = [
  // HDFC Bank
  {
    name: "HDFC Bank",
    headerSignatures: [
      [
        "date",
        "narration",
        "chq ref number",
        "value dat",
        "withdrawal amt",
        "deposit amt",
        "closing balance",
      ],
    ],
    mapping: {
      date: "Date",
      description: "Narration",
      debit: "Withdrawal Amt.",
      credit: "Deposit Amt.",
      balance: "Closing Balance",
      reference: "Chq./Ref.Number",
    },
    dateFormat: "DD/MM/YY",
    defaultCurrency: "INR",
  },
  // SBI
  {
    name: "State Bank of India",
    headerSignatures: [
      ["txn date", "value date", "description", "ref no chq no", "debit", "credit", "balance"],
    ],
    mapping: {
      date: "Txn Date",
      description: "Description",
      debit: "Debit",
      credit: "Credit",
      balance: "Balance",
      reference: "Ref No./Chq.No.",
    },
    dateFormat: "DD MMM YYYY",
    defaultCurrency: "INR",
  },
  // ICICI Bank
  {
    name: "ICICI Bank",
    headerSignatures: [
      [
        "s no",
        "value date",
        "transaction date",
        "cheque number",
        "transaction remarks",
        "withdrawal amount inr",
        "deposit amount inr",
        "balance inr",
      ],
      ["transaction date", "value date", "description", "debit", "credit", "balance"],
    ],
    mapping: {
      date: "Transaction Date",
      description: "Transaction Remarks",
      debit: "Withdrawal Amount (INR)",
      credit: "Deposit Amount (INR)",
      balance: "Balance (INR)",
    },
    dateFormat: "DD/MM/YYYY",
    defaultCurrency: "INR",
  },
  // Axis Bank
  {
    name: "Axis Bank",
    headerSignatures: [["tran date", "chq no", "particulars", "dr", "cr", "bal", "init br"]],
    mapping: {
      date: "Tran Date",
      description: "Particulars",
      debit: "DR",
      credit: "CR",
      balance: "BAL",
    },
    dateFormat: "DD-MM-YYYY",
    defaultCurrency: "INR",
  },
  // Kotak Mahindra Bank
  {
    name: "Kotak Mahindra Bank",
    headerSignatures: [
      [
        "sl no",
        "transaction date",
        "value date",
        "description",
        "chq ref no",
        "debit",
        "credit",
        "balance",
      ],
    ],
    mapping: {
      date: "Transaction Date",
      description: "Description",
      debit: "Debit",
      credit: "Credit",
      balance: "Balance",
      reference: "Chq / Ref No.",
    },
    dateFormat: "DD/MM/YYYY",
    defaultCurrency: "INR",
  },
  // Generic: debit/credit split
  {
    name: "Generic (Debit/Credit)",
    headerSignatures: [["date", "description", "debit", "credit"]],
    mapping: { date: "Date", description: "Description", debit: "Debit", credit: "Credit" },
    dateFormat: "auto",
  },
  // Generic: single amount
  {
    name: "Generic (Amount)",
    headerSignatures: [["date", "description", "amount"]],
    mapping: { date: "Date", description: "Description", amount: "Amount" },
    dateFormat: "auto",
  },
];

/* ------------------------------------------------------------------ detection */

/**
 * Match headers against known institution signatures. Returns the layout if
 * ALL normalized headers in a signature are present in the file's headers.
 */
export function detectLayout(headers: string[]): InstitutionLayout | null {
  const normalized = new Set(headers.map(normalizeHeader));

  for (const layout of KNOWN_LAYOUTS) {
    for (const sig of layout.headerSignatures) {
      if (sig.every((h) => normalized.has(h))) {
        return layout;
      }
    }
  }
  return null;
}

/* ------------------------------------------------------------------ auto-mapping */

/** Common aliases for each field, normalized. */
const DATE_ALIASES = [
  "date",
  "txn date",
  "transaction date",
  "tran date",
  "posting date",
  "value date",
  "trans date",
  "booked date",
];
const DESC_ALIASES = [
  "description",
  "narration",
  "particulars",
  "transaction remarks",
  "remarks",
  "details",
  "memo",
  "payee",
  "transaction description",
];
const AMOUNT_ALIASES = ["amount", "transaction amount", "txn amount"];
const DEBIT_ALIASES = [
  "debit",
  "withdrawal",
  "withdrawal amt",
  "withdrawal amount",
  "withdrawal amount inr",
  "dr",
  "debit amount",
  "money out",
];
const CREDIT_ALIASES = [
  "credit",
  "deposit",
  "deposit amt",
  "deposit amount",
  "deposit amount inr",
  "cr",
  "credit amount",
  "money in",
];
const BALANCE_ALIASES = [
  "balance",
  "closing balance",
  "running balance",
  "balance inr",
  "bal",
  "available balance",
];
const REF_ALIASES = [
  "reference",
  "ref",
  "ref no",
  "reference number",
  "chq ref number",
  "cheque number",
  "chq no",
  "chq ref no",
  "transaction id",
  "transaction ref",
];

function findColumn(headers: string[], aliases: string[]): string | undefined {
  const normalizedHeaders = headers.map(normalizeHeader);
  for (const alias of aliases) {
    const idx = normalizedHeaders.indexOf(alias);
    if (idx >= 0) return headers[idx]; // return original header name
  }
  return undefined;
}

/**
 * Fallback auto-mapping: try to identify date, description, and amount columns
 * by common header names.
 */
export function autoMapColumns(headers: string[]): ColumnMapping | null {
  const date = findColumn(headers, DATE_ALIASES);
  const description = findColumn(headers, DESC_ALIASES);

  if (!date || !description) return null;

  const amount = findColumn(headers, AMOUNT_ALIASES);
  const debit = findColumn(headers, DEBIT_ALIASES);
  const credit = findColumn(headers, CREDIT_ALIASES);
  const balance = findColumn(headers, BALANCE_ALIASES);
  const reference = findColumn(headers, REF_ALIASES);

  // Need at least one amount column
  if (!amount && !debit && !credit) return null;

  const mapping: ColumnMapping = { date, description };
  if (amount && !debit && !credit) {
    mapping.amount = amount;
  } else if (debit || credit) {
    if (debit) mapping.debit = debit;
    if (credit) mapping.credit = credit;
  }
  if (balance) mapping.balance = balance;
  if (reference) mapping.reference = reference;

  return mapping;
}

/* ------------------------------------------------------------------ main entry */

export interface SuggestMappingResult {
  layout: InstitutionLayout | null;
  mapping: ColumnMapping | null;
  needsUserMapping: boolean;
}

/**
 * Main entry point: try known layouts first, then auto-map, then signal that
 * the user needs to manually map columns.
 */
export function suggestMapping(headers: string[]): SuggestMappingResult {
  // 1. Try known layouts
  const layout = detectLayout(headers);
  if (layout) {
    return { layout, mapping: layout.mapping, needsUserMapping: false };
  }

  // 2. Try auto-mapping
  const mapping = autoMapColumns(headers);
  if (mapping) {
    return { layout: null, mapping, needsUserMapping: false };
  }

  // 3. Give up — user must map manually
  return { layout: null, mapping: null, needsUserMapping: true };
}
