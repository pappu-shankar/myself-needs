import type { ColumnMapping } from "@/modules/finance/contracts";
import { parseStatement } from "@/modules/finance/contracts";
import {
  getColumnMappingAction,
  suggestTransfersAction,
} from "@/modules/finance/actions/domain/import";
import { headerSignature, type CandidateRow } from "./statement-types";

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
