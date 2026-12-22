import type { ColumnMapping } from "@/modules/finance/contracts";
import { parseStatement } from "@/modules/finance/contracts";
import {
  getColumnMappingAction,
  suggestCategoriesAction,
  suggestTransfersAction,
} from "@/modules/finance/actions/domain/import";
import {
  SUGGEST_CHUNK,
  headerSignature,
  type CandidateRow,
  type CategorySuggestion,
} from "./statement-types";

/**
 * Category suggestions for every row, keyed by the row's index in the whole
 * statement. The action takes at most `SUGGEST_CHUNK` items, so a long
 * statement is asked in pieces. Null when any piece fails: suggestions are
 * best-effort and a partial set would look arbitrary.
 */
export async function loadCategorySuggestions(
  rows: CandidateRow[],
): Promise<Record<string, CategorySuggestion | null> | null> {
  const items = rows.map((r) => ({
    normalizedDescription: r.normalizedDescription,
    sign: (r.signedAmountMinor < 0 ? "debit" : "credit") as "debit" | "credit",
  }));
  const suggestions: Record<string, CategorySuggestion | null> = {};
  for (let start = 0; start < items.length; start += SUGGEST_CHUNK) {
    const res = await suggestCategoriesAction({ items: items.slice(start, start + SUGGEST_CHUNK) });
    if (!res.ok || !res.data) return null;
    for (const [key, value] of Object.entries(
      res.data as Record<string, CategorySuggestion | null>,
    )) {
      suggestions[String(start + Number(key))] = value;
    }
  }
  return suggestions;
}

/**
 * The mapping saved for this file's column layout, if any. The file is read once
 * without a mapping only to get its headers; a saved choice then wins over auto-detection.
 */
export async function loadSavedMapping(
  text: string,
  currency: string,
): Promise<ColumnMapping | null> {
  try {
    const { headers } = parseStatement(text, currency);
    if (headers.length === 0) return null;
    const res = await getColumnMappingAction({ headerSignature: headerSignature(headers) });
    if (!res.ok || !res.data) return null;
    const saved = JSON.parse(res.data.mapping) as Partial<ColumnMapping>;
    const usable =
      typeof saved.date === "string" &&
      typeof saved.description === "string" &&
      (typeof saved.amount === "string" || typeof saved.debit === "string");
    return usable ? (saved as ColumnMapping) : null;
  } catch {
    return null;
  }
}

/** Row position to the likely other account (null when it cannot be told). Best-effort. */
export async function loadTransferSuggestions(
  accountId: number,
  rows: CandidateRow[],
): Promise<Map<number, number | null>> {
  try {
    const res = await suggestTransfersAction({
      accountId,
      rows: rows.slice(0, 2000).map((r) => ({
        date: r.date,
        description: r.description,
        signedAmountMinor: r.signedAmountMinor,
      })),
    });
    if (!res.ok || !res.data) return new Map();
    return new Map(res.data.map((s) => [s.index, s.accountId]));
  } catch {
    return new Map();
  }
}
