import { getDb } from "@/modules/core/db/client";
import { DomainError } from "@/modules/core/errors";
import { createTransaction } from "./transactions";
import { getAccountByIdRow } from "../../db/queries/domain/accounts";
import { identityKey, type RowIdentity } from "../../importers/identity";
import { normalizeDescription } from "../../importers/parse-csv";
import {
  getImportBatchById,
  insertImportBatch,
  listAccountMovements,
  listImportedTransactions,
  updateImportBatchCounts,
  upsertCategoryMapping,
} from "../../db/queries/domain/import";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface StatementRow extends RowIdentity {
  /** Which copy of an identical row this is; see `numberCopies`. */
  occurrenceIndex: number;
}

export interface CommitCandidateInput extends StatementRow {
  /** User decision from the review UI. */
  type: "income" | "expense" | "transfer";
  categoryId: number | null;
  /** For transfers: the destination account. */
  toAccountId: number | null;
  toAmountMinor: number | null;
}

export interface CommitBatchInput {
  importBatchId: number;
  accountId: number;
  candidates: CommitCandidateInput[];
}

export interface CommitBatchResult {
  committed: number;
  /** Duplicates that were skipped. */
  skipped: number;
  errors: Array<{ rowIndex: number; message: string }>;
}

// ---------------------------------------------------------------------------
// Create batch
// ---------------------------------------------------------------------------

export function createImportBatch(input: {
  accountId: number;
  fileName: string;
  fileType: "csv" | "pdf" | "xlsx";
  institutionId: number | null;
  periodStart: string | null;
  periodEnd: string | null;
  parserUsed: string | null;
  totalRows: number;
}): { id: number } {
  const account = getAccountByIdRow(input.accountId);
  if (!account) throw new DomainError("The account no longer exists.");
  return insertImportBatch({
    accountId: input.accountId,
    fileName: input.fileName,
    fileType: input.fileType,
    institutionId: input.institutionId,
    periodStart: input.periodStart,
    periodEnd: input.periodEnd,
    parserUsed: input.parserUsed,
    totalRows: input.totalRows,
    committedRows: 0,
    skippedRows: 0,
    duplicateRows: 0,
    status: "pending",
  });
}

// ---------------------------------------------------------------------------
// Commit batch
// ---------------------------------------------------------------------------

/**
 * Commits accepted import candidates as real transactions. For each candidate:
 *
 * 1. Check dedup — skip if the ledger already holds this copy of the row.
 * 2. Create a transaction with import provenance.
 * 3. Learn the category mapping so future imports auto-categorize the same payee.
 * 4. Update batch counts.
 *
 * All inside a DB transaction for atomicity. Idempotent: re-sending the same
 * chunk skips everything already committed.
 */
export function commitImportBatch(input: CommitBatchInput): CommitBatchResult {
  const { importBatchId, accountId, candidates } = input;

  const batch = getImportBatchById(importBatchId);
  if (!batch) throw new DomainError("Import batch not found.");

  const account = getAccountByIdRow(accountId);
  if (!account) throw new DomainError("The account no longer exists.");
  if (batch.accountId !== accountId) {
    throw new DomainError("This import batch belongs to a different account.");
  }

  return getDb().transaction(() => {
    // Counted before this chunk inserts anything, so two identical rows in one
    // chunk are compared with the same starting ledger.
    const held = countLedgerCopies(accountId, candidates);
    let committed = 0;
    let skipped = 0;
    const errors: Array<{ rowIndex: number; message: string }> = [];

    for (let i = 0; i < candidates.length; i++) {
      const candidate = candidates[i];

      // 1. Dedup check
      if (isAlreadyHeld(held, candidate)) {
        skipped++;
        continue;
      }

      // 2. Create transaction with provenance
      try {
        const amountMinor = Math.abs(candidate.signedAmountMinor);
        if (amountMinor === 0) {
          errors.push({ rowIndex: i, message: "Zero-amount transaction skipped." });
          continue;
        }

        createTransaction({
          type: candidate.type,
          accountId,
          toAccountId: candidate.type === "transfer" ? (candidate.toAccountId ?? null) : null,
          categoryId: candidate.type === "transfer" ? null : candidate.categoryId,
          amountMinor,
          currency: account.currency,
          toAmountMinor: candidate.type === "transfer" ? (candidate.toAmountMinor ?? null) : null,
          date: candidate.date,
          note: candidate.description,
          // Provenance
          source: "import",
          method: "statement_import",
          confidence: "reported",
          asOf: candidate.date,
          importBatchId,
          externalRef: candidate.externalRef,
        });

        committed++;

        // 3. Learn category mapping
        const payee = normalizeDescription(candidate.description);
        if (candidate.categoryId != null && payee) {
          upsertCategoryMapping(payee, candidate.categoryId);
        }
      } catch (err) {
        const message = err instanceof DomainError ? err.message : "Failed to create transaction.";
        errors.push({ rowIndex: i, message });
      }
    }

    // 4. Update batch counts
    updateImportBatchCounts(importBatchId, {
      totalRows: batch.totalRows,
      committedRows: (batch.committedRows ?? 0) + committed,
      skippedRows: (batch.skippedRows ?? 0) + skipped,
      duplicateRows: (batch.duplicateRows ?? 0) + skipped,
      status: committed > 0 || skipped > 0 ? "committed" : batch.status,
    });

    return { committed, skipped, errors };
  });
}

// ---------------------------------------------------------------------------
// Duplicates
// ---------------------------------------------------------------------------

function countLedgerCopies(accountId: number, rows: RowIdentity[]): Map<string, number> {
  const counts = new Map<string, number>();
  const movements = listAccountMovements(
    accountId,
    rows.map((row) => row.date),
  );
  for (const movement of movements) {
    const key = identityKey(movement);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

function isAlreadyHeld(held: Map<string, number>, row: StatementRow): boolean {
  return (held.get(identityKey(row)) ?? 0) > row.occurrenceIndex;
}

/** Positions in `rows` that the ledger already holds, for the review screen. */
export function findDuplicateRows(accountId: number, rows: StatementRow[]): number[] {
  const held = countLedgerCopies(accountId, rows);
  return rows.flatMap((row, index) => (isAlreadyHeld(held, row) ? [index] : []));
}

/**
 * Imported rows that look the same but arrived in different batches. Read-only:
 * the user decides which to void, since two real payments can look identical.
 */
export function listPossibleImportDuplicates() {
  const groups = new Map<string, ReturnType<typeof listImportedTransactions>>();
  for (const row of listImportedTransactions()) {
    const key = JSON.stringify([
      row.accountId,
      identityKey({
        date: row.date,
        signedAmountMinor: row.type === "income" ? row.amountMinor : -row.amountMinor,
        description: row.note ?? "",
        externalRef: row.externalRef,
      }),
    ]);
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }

  return [...groups.values()]
    .filter((rows) => new Set(rows.map((row) => row.importBatchId)).size > 1)
    .map((rows) => ({ ...rows[0], copies: rows.length }));
}
