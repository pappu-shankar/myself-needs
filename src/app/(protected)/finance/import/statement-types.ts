import type { ImportCandidate } from "@/modules/finance/contracts";
import { toMinor } from "@/lib/format";

export const CHUNK = 200;
export const PREVIEW_CHUNK = 500;
/** `suggestCategoriesAction` accepts at most this many items per call. */
export const SUGGEST_CHUNK = 500;

export interface AccountOption {
  id: number;
  name: string;
  currency: string;
  institutionId: number | null;
}

export type Step = "upload" | "mapping" | "review" | "committing" | "done";

export interface CategorySuggestion {
  categoryId: number;
  categoryName: string;
  categoryType: "income" | "expense";
  confidence: number;
  source: string;
}

export interface CandidateRow extends ImportCandidate {
  accepted: boolean;
  type: "income" | "expense";
  categoryId: number | null;
  categorySuggestion: CategorySuggestion | null;
  isDuplicate: boolean;
  /** The user's other account this row is a transfer with; null for an ordinary row. */
  transferToAccountId: number | null;
  /** Amount on the other account's side, as typed (major units), for cross-currency transfers. */
  transferAmount: string;
  /** "Looks like a transfer" hint from the server, until the user answers it. */
  transferSuggestion: { accountId: number | null } | null;
}

export interface CommitTotals {
  committed: number;
  skipped: number;
  errors: Array<{ rowIndex: number; message: string }>;
}

export function toStatementRow(row: CandidateRow) {
  return {
    date: row.date,
    description: row.description,
    signedAmountMinor: row.signedAmountMinor,
    externalRef: row.externalRef,
  };
}

/** The amount typed for the other account's side, in that account's minor units, or null when empty or invalid. */
export function parseTransferAmount(text: string, currency: string): number | null {
  const value = Number(text.replace(/,/g, "").trim());
  if (!text.trim() || !Number.isFinite(value) || value <= 0) return null;
  return toMinor(value, currency);
}

/** Why a row's transfer cannot be imported yet, or null when it is fine (or not a transfer). */
export function transferProblem(
  row: CandidateRow,
  statementCurrency: string,
  accounts: AccountOption[],
): string | null {
  if (row.transferToAccountId == null) return null;
  const other = accounts.find((a) => a.id === row.transferToAccountId);
  if (!other) return "Pick the other account.";
  if (
    other.currency !== statementCurrency &&
    parseTransferAmount(row.transferAmount, other.currency) == null
  ) {
    return `Enter the amount in ${other.currency}.`;
  }
  return null;
}

/**
 * The name the import batch records: the uploaded file's own name, trimmed and
 * kept within the 500 characters the batch accepts. Only a file with no name
 * (a pasted blob) falls back to a generic one.
 */
export function batchFileName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "statement.csv";
  if (trimmed.length <= 500) return trimmed;
  const dot = trimmed.lastIndexOf(".");
  const ext = dot > 0 && trimmed.length - dot <= 10 ? trimmed.slice(dot) : "";
  return trimmed.slice(0, 500 - ext.length) + ext;
}

/** A stable key for a file's column layout: the headers, trimmed, lower-cased and order-free. */
export function headerSignature(headers: string[]): string {
  const joined = headers
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean)
    .sort()
    .join("|");
  if (joined.length <= 480) return joined;
  let hash = 5381;
  for (let i = 0; i < joined.length; i++) hash = ((hash << 5) + hash + joined.charCodeAt(i)) | 0;
  return `${joined.slice(0, 400)}#${(hash >>> 0).toString(36)}`;
}

/**
 * True while a row's category is still exactly the learned model's guess. Such
 * a row is not saved as a payee rule on commit: a wrong guess would otherwise
 * return next time as a certain "rule". A category a person chose, or one a
 * rule supplied, still teaches.
 */
export function isUntouchedModelGuess(
  row: Pick<CandidateRow, "categoryId" | "categorySuggestion">,
): boolean {
  const suggestion = row.categorySuggestion;
  return suggestion?.source === "model" && row.categoryId === suggestion.categoryId;
}
