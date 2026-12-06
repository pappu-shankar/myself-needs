/**
 * What makes two statement rows "the same transaction". Isomorphic: the review
 * screen numbers repeated rows with it and the server matches ledger rows with
 * it, so the two can never drift apart. The server always derives it itself.
 */
import { normalizeDescription } from "./parse-csv";

export interface RowIdentity {
  date: string;
  /** Negative = money out of the account, positive = money in. */
  signedAmountMinor: number;
  /** Raw description, as stored in a transaction's note. */
  description: string;
  externalRef: string | null;
}

export function identityKey(row: RowIdentity): string {
  return JSON.stringify([
    row.date,
    row.signedAmountMinor,
    normalizeDescription(row.description),
    row.externalRef ?? "",
  ]);
}

/**
 * Says which copy of its identity each row is, counting from zero. A statement
 * may legitimately hold two identical rows (two metro rides), so a row is a
 * duplicate only when the ledger already holds more copies than its number.
 * `taken` counts copies already accounted for before these rows.
 */
export function numberCopies(rows: RowIdentity[], taken: RowIdentity[] = []): number[] {
  const seen = new Map<string, number>();
  const next = (row: RowIdentity) => {
    const key = identityKey(row);
    const index = seen.get(key) ?? 0;
    seen.set(key, index + 1);
    return index;
  };
  taken.forEach(next);
  return rows.map(next);
}

/**
 * A transfer shows on both accounts' statements, worded differently by each
 * bank ("NEFT to Savings" out, "NEFT from Current" in), so its description and
 * reference cannot identify it. A transfer leg is matched on the day and the
 * signed amount from this account's point of view alone.
 */
export function transferLegKey(row: Pick<RowIdentity, "date" | "signedAmountMinor">): string {
  return JSON.stringify([row.date, row.signedAmountMinor]);
}
