import { getDb } from "@/modules/core/db/client";
import { DomainError } from "@/modules/core/errors";
import { createTransaction } from "./transactions";
import { detectTransferPairs } from "./transfer-detect";
import { getAccountByIdRow, listAccounts } from "../../db/queries/domain/accounts";
import { identityKey, transferLegKey, type RowIdentity } from "../../importers/identity";
import { normalizeDescription } from "../../importers/parse-csv";
import {
  getImportBatchById,
  insertImportBatch,
  listAccountMovements,
  listImportedTransactions,
  updateImportBatchCounts,
  upsertCategoryMapping,
} from "../../db/queries/domain/import";

// Types

export interface StatementRow extends RowIdentity {
  /** Which copy of an identical row this is; see `numberCopies`. */
  occurrenceIndex: number;
}

export interface CommitCandidateInput extends StatementRow {
  /** User decision from the review UI. */
  type: "income" | "expense" | "transfer";
  categoryId: number | null;
  /**
   * Whether this row's category may become a payee rule. False when the
   * category is still the learned model's guess: a wrong guess saved as a rule
   * would come back as a certain "rule" next time. Defaults to true.
   */
  learnCategory?: boolean;
  /** For transfers: the OTHER account of the movement (never the statement's own). */
  toAccountId: number | null;
  /**
   * For transfers between accounts in different currencies: the amount on the
   * other account's side, in its currency (amount received for an outgoing row,
   * amount sent for an incoming one). Left empty for same-currency transfers.
   */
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

// Create batch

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

// Commit batch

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
    const alreadyHeld = heldFlags(countLedgerCopies(accountId, candidates), candidates);
    let committed = 0;
    let skipped = 0;
    const errors: Array<{ rowIndex: number; message: string }> = [];

    for (let i = 0; i < candidates.length; i++) {
      const candidate = candidates[i];

      if (alreadyHeld[i]) {
        skipped++;
        continue;
      }

      try {
        const amountMinor = Math.abs(candidate.signedAmountMinor);
        if (amountMinor === 0) {
          errors.push({ rowIndex: i, message: "Zero-amount transaction skipped." });
          continue;
        }

        createTransaction(
          candidate.type === "transfer"
            ? transferEntry(account, candidate, amountMinor, importBatchId)
            : {
                type: candidate.type,
                accountId,
                toAccountId: null,
                categoryId: candidate.categoryId,
                amountMinor,
                currency: account.currency,
                toAmountMinor: null,
                ...provenance(candidate, importBatchId),
              },
        );

        committed++;

        const payee = normalizeDescription(candidate.description);
        if (
          candidate.type !== "transfer" &&
          candidate.categoryId != null &&
          candidate.learnCategory !== false &&
          payee
        ) {
          upsertCategoryMapping(payee, candidate.categoryId);
        }
      } catch (err) {
        const message = err instanceof DomainError ? err.message : "Failed to create transaction.";
        errors.push({ rowIndex: i, message });
      }
    }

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

function provenance(candidate: StatementRow, importBatchId: number) {
  return {
    date: candidate.date,
    note: candidate.description,
    source: "import" as const,
    method: "statement_import" as const,
    confidence: "reported" as const,
    asOf: candidate.date,
    importBatchId,
    externalRef: candidate.externalRef,
  };
}

/**
 * One transfer for one statement row. An outgoing row moves money from the
 * statement's account to the counterpart; an incoming row is the counterpart
 * sending it, so the counterpart is the source. The row's direction comes from
 * its sign, never from the client.
 */
function transferEntry(
  account: NonNullable<ReturnType<typeof getAccountByIdRow>>,
  candidate: CommitCandidateInput,
  amountMinor: number,
  importBatchId: number,
) {
  if (candidate.toAccountId == null) {
    throw new DomainError("Pick the other account for a transfer.");
  }
  if (candidate.toAccountId === account.id) {
    throw new DomainError("A transfer needs a different account than the statement's own.");
  }
  const other = getAccountByIdRow(candidate.toAccountId);
  if (!other) throw new DomainError("The other account no longer exists.");
  const crossCurrency = other.currency !== account.currency;
  const outgoing = candidate.signedAmountMinor < 0;
  const otherAmount = candidate.toAmountMinor;

  const base = {
    type: "transfer" as const,
    categoryId: null,
    ...provenance(candidate, importBatchId),
  };
  if (outgoing) {
    return {
      ...base,
      accountId: account.id,
      currency: account.currency,
      toAccountId: other.id,
      amountMinor,
      toAmountMinor: crossCurrency ? otherAmount : null,
    };
  }
  if (crossCurrency && (otherAmount == null || otherAmount <= 0)) {
    throw new DomainError("Enter the amount that was sent from the other account.");
  }
  return {
    ...base,
    accountId: other.id,
    currency: other.currency,
    toAccountId: account.id,
    amountMinor: crossCurrency ? (otherAmount as number) : amountMinor,
    toAmountMinor: crossCurrency ? amountMinor : null,
  };
}

// Duplicates

interface LedgerCopies {
  /** Copies by full identity (day, amount, description, reference). */
  exact: Map<string, number>;
  /** Of those, the transfer legs. */
  exactTransfers: Map<string, number>;
  /** Transfer legs by day and signed amount, wording ignored. */
  transferLegs: Map<string, number>;
}

function countLedgerCopies(accountId: number, rows: RowIdentity[]): LedgerCopies {
  const held: LedgerCopies = {
    exact: new Map(),
    exactTransfers: new Map(),
    transferLegs: new Map(),
  };
  const add = (map: Map<string, number>, key: string) => map.set(key, (map.get(key) ?? 0) + 1);
  const movements = listAccountMovements(
    accountId,
    rows.map((row) => row.date),
  );
  // A corrected row and its replacement are one transaction: each identity it
  // has had counts once, so a correction that kept the amount and day does not
  // explain two statement rows. And when the chain became a transfer, a match on
  // any of its identities uses up its transfer leg (see `heldFlags`), so an
  // expense corrected into a transfer cannot explain a second row through it.
  const chainLegs = new Map<number, Set<string>>();
  for (const movement of movements) {
    if (!movement.isTransfer) continue;
    const legs = chainLegs.get(movement.chainId) ?? new Set<string>();
    legs.add(transferLegKey(movement));
    chainLegs.set(movement.chainId, legs);
  }
  const counted = new Set<string>();
  const once = (kind: keyof LedgerCopies, chainId: number, key: string) => {
    const tag = JSON.stringify([kind, chainId, key]);
    if (counted.has(tag)) return;
    counted.add(tag);
    add(held[kind], key);
  };
  for (const movement of movements) {
    const key = identityKey(movement);
    const leg = transferLegKey(movement);
    once("exact", movement.chainId, key);
    if (chainLegs.get(movement.chainId)?.has(leg)) once("exactTransfers", movement.chainId, key);
    if (movement.isTransfer) once("transferLegs", movement.chainId, leg);
  }
  return held;
}

/**
 * Whether the ledger already holds this row. Walks the rows in order because a
 * transfer leg recorded from the other account's statement is matched loosely
 * (see `transferLegKey`), and each such leg may explain only one row.
 */
function heldFlags(held: LedgerCopies, rows: StatementRow[]): boolean[] {
  const legs = new Map(held.transferLegs);
  const takeLeg = (row: StatementRow) => {
    const key = transferLegKey(row);
    const left = legs.get(key) ?? 0;
    if (left > 0) legs.set(key, left - 1);
    return left > 0;
  };
  return rows.map((row) => {
    const key = identityKey(row);
    if ((held.exact.get(key) ?? 0) > row.occurrenceIndex) {
      // An exact match on a transfer leg also uses up that leg.
      if ((held.exactTransfers.get(key) ?? 0) > row.occurrenceIndex) takeLeg(row);
      return true;
    }
    return takeLeg(row);
  });
}

/** Positions in `rows` that the ledger already holds, for the review screen. */
export function findDuplicateRows(accountId: number, rows: StatementRow[]): number[] {
  const flags = heldFlags(countLedgerCopies(accountId, rows), rows);
  return rows.flatMap((_row, index) => (flags[index] ? [index] : []));
}

export interface TransferSuggestion {
  /** Position of the row in the statement. */
  index: number;
  /** The likely counterpart account, when one can be told apart. */
  accountId: number | null;
  reason: string;
}

/**
 * Rows that look like transfers, for the review screen to ask about. Nothing is
 * decided here: the user answers yes or no. A row is suggested when it pairs
 * with an opposite row of the same amount on the same or next day
 * (`detectTransferPairs`). The counterpart is named only when the description
 * mentions exactly one of the user's other accounts, or when there is just one
 * other account in the same currency.
 */
export function suggestTransfers(
  accountId: number,
  rows: Array<{ date: string; signedAmountMinor: number; description: string }>,
): TransferSuggestion[] {
  const current = getAccountByIdRow(accountId);
  if (!current) return [];
  const others = listAccounts().filter((account) => account.id !== accountId);
  const pairs = detectTransferPairs(
    rows.map((row) => ({ ...row, normalizedDescription: normalizeDescription(row.description) })),
    current.currency,
  );

  const guess = (description: string): number | null => {
    const lower = description.toLowerCase();
    const named = others.filter((account) => lower.includes(account.name.toLowerCase()));
    if (named.length === 1) return named[0].id;
    const sameCurrency = others.filter((account) => account.currency === current.currency);
    return named.length === 0 && sameCurrency.length === 1 ? sameCurrency[0].id : null;
  };

  return pairs
    .flatMap((pair) => [pair.debitIndex, pair.creditIndex].map((index) => ({ index, pair })))
    .sort((a, b) => a.index - b.index)
    .map(({ index, pair }) => ({
      index,
      accountId: others.length === 0 ? null : guess(rows[index].description),
      reason: pair.reason,
    }));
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
