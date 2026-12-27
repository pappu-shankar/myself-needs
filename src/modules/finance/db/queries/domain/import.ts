import { and, desc, eq, inArray, isNotNull, isNull, or, sql } from "drizzle-orm";
import { getDb } from "@/modules/core/db/client";
import { importBatches } from "../../schema/domain/import-batches";
import { categoryMappings } from "../../schema/domain/category-mappings";
import { columnMappings } from "../../schema/domain/column-mappings";
import { transactions } from "../../schema/domain/transactions";

export type NewImportBatch = typeof importBatches.$inferInsert;

/** SQLite's `IN` clause has a variable limit; chunk large arrays. */
const CHUNK = 500;

// Import batches

export function insertImportBatch(entry: NewImportBatch): { id: number } {
  return getDb().insert(importBatches).values(entry).returning({ id: importBatches.id }).get();
}

export function getImportBatchById(id: number) {
  return getDb().select().from(importBatches).where(eq(importBatches.id, id)).get();
}

export function updateImportBatchCounts(
  id: number,
  counts: {
    totalRows: number;
    committedRows: number;
    skippedRows: number;
    duplicateRows: number;
    status: "pending" | "committed" | "partial";
  },
): void {
  getDb().update(importBatches).set(counts).where(eq(importBatches.id, id)).run();
}

export function listImportBatches(limit = 25) {
  return getDb()
    .select()
    .from(importBatches)
    .orderBy(desc(importBatches.createdAt))
    .limit(limit)
    .all();
}

// Category mappings (learned auto-categorization)

/** All mappings — for batch lookups in the categorization service. */
export function listCategoryMappings() {
  return getDb()
    .select({
      normalizedPayee: categoryMappings.normalizedPayee,
      categoryId: categoryMappings.categoryId,
      hitCount: categoryMappings.hitCount,
    })
    .from(categoryMappings)
    .all();
}

export function upsertCategoryMapping(normalizedPayee: string, categoryId: number): void {
  getDb()
    .insert(categoryMappings)
    .values({ normalizedPayee, categoryId, hitCount: 1 })
    .onConflictDoUpdate({
      target: categoryMappings.normalizedPayee,
      set: {
        categoryId,
        hitCount: sql`${categoryMappings.hitCount} + 1`,
        updatedAt: sql`(current_timestamp)`,
      },
    })
    .run();
}

// Column mappings (remembered CSV layouts)

export function getColumnMapping(headerSignature: string) {
  return getDb()
    .select({
      mapping: columnMappings.mapping,
      dateFormat: columnMappings.dateFormat,
    })
    .from(columnMappings)
    .where(eq(columnMappings.headerSignature, headerSignature))
    .get();
}

export function upsertColumnMapping(
  headerSignature: string,
  mapping: string,
  dateFormat: string | null,
  institutionId: number | null,
  label: string | null,
): void {
  getDb()
    .insert(columnMappings)
    .values({ headerSignature, mapping, dateFormat, institutionId, label })
    .onConflictDoUpdate({
      target: columnMappings.headerSignature,
      set: {
        mapping,
        dateFormat,
        institutionId,
        label,
      },
    })
    .run();
}

// Deduplication

/**
 * Ledger rows on the given dates that move money in or out of the account,
 * signed from that account's point of view, each tagged with the correction
 * chain it belongs to (`chainId`: the id of the chain's live row).
 *
 * Live rows are included, and so are imported rows that were corrected away
 * when their chain still ends in a live row on this account: a statement row
 * keeps its original wording, date and amount after the user fixes them, so its
 * pre-correction identity is what a re-import must match. Left out:
 * - a row that was only voided (or whose correction was later voided), so a
 *   voided import can be imported again;
 * - a corrected row that was typed by hand, since no statement holds its typo;
 * - a corrected row whose correction moved it off this account (a transfer to
 *   the wrong account, fixed), since this account's statement never showed it.
 */
export function listAccountMovements(accountId: number, dates: string[]) {
  const unique = [...new Set(dates)];
  const movements: Array<{
    date: string;
    signedAmountMinor: number;
    description: string;
    externalRef: string | null;
    /** A transfer leg: the other account's statement words it differently. */
    isTransfer: boolean;
    /** The live row this one is, or was corrected into. */
    chainId: number;
  }> = [];

  for (let i = 0; i < unique.length; i += CHUNK) {
    const rows = getDb()
      .select({
        id: transactions.id,
        date: transactions.date,
        type: transactions.type,
        accountId: transactions.accountId,
        amountMinor: transactions.amountMinor,
        toAccountId: transactions.toAccountId,
        toAmountMinor: transactions.toAmountMinor,
        note: transactions.note,
        externalRef: transactions.externalRef,
        importBatchId: transactions.importBatchId,
        voidedAt: transactions.voidedAt,
        supersededById: transactions.supersededById,
      })
      .from(transactions)
      .where(
        and(
          or(eq(transactions.accountId, accountId), eq(transactions.toAccountId, accountId)),
          inArray(transactions.date, unique.slice(i, i + CHUNK)),
          or(isNull(transactions.voidedAt), isNotNull(transactions.supersededById)),
        ),
      )
      .all();

    const known = new Map<number, ChainLink>(rows.map((row) => [row.id, row]));
    const liveEnd = correctionChainEnds(
      rows.flatMap((row) => (row.voidedAt !== null && row.importBatchId !== null ? [row.id] : [])),
      known,
    );
    const touches = (id: number) => {
      const end = known.get(id);
      return end?.accountId === accountId || end?.toAccountId === accountId;
    };

    for (const row of rows) {
      const chainId = row.voidedAt === null ? row.id : liveEnd.get(row.id);
      if (chainId == null || !touches(chainId)) continue;
      const incoming = row.type === "income" || row.accountId !== accountId;
      const amount =
        row.accountId !== accountId ? (row.toAmountMinor ?? row.amountMinor) : row.amountMinor;
      movements.push({
        date: row.date,
        signedAmountMinor: incoming ? amount : -amount,
        description: row.note ?? "",
        externalRef: row.externalRef,
        isTransfer: row.type === "transfer",
        chainId,
      });
    }
  }

  return movements;
}

interface ChainLink {
  accountId: number;
  toAccountId: number | null;
  voidedAt: string | null;
  supersededById: number | null;
}

/**
 * For each corrected row, the id of the live row its correction chain ends in.
 * A chain that ends in a plain void (or a missing row) has no entry. Follows the
 * `superseded_by_id` links a level at a time, fetching each level in one query;
 * the level cap only guards against a corrupt link that loops.
 */
function correctionChainEnds(ids: number[], known: Map<number, ChainLink>): Map<number, number> {
  const ends = new Map<number, number>();
  // Where each starting row has got to so far.
  let frontier = new Map(ids.map((id) => [id, id]));
  for (let level = 0; frontier.size > 0 && level < 100; level++) {
    const missing = [...new Set(frontier.values())].filter((id) => !known.has(id));
    for (let i = 0; i < missing.length; i += CHUNK) {
      const found = getDb()
        .select({
          id: transactions.id,
          accountId: transactions.accountId,
          toAccountId: transactions.toAccountId,
          voidedAt: transactions.voidedAt,
          supersededById: transactions.supersededById,
        })
        .from(transactions)
        .where(inArray(transactions.id, missing.slice(i, i + CHUNK)))
        .all();
      for (const row of found) known.set(row.id, row);
    }
    const next = new Map<number, number>();
    for (const [start, at] of frontier) {
      const row = known.get(at);
      if (row?.voidedAt === null) ends.set(start, at);
      else if (row?.supersededById != null) next.set(start, row.supersededById);
    }
    frontier = next;
  }
  return ends;
}

/** Every non-voided row that came from a statement import, oldest first. */
export function listImportedTransactions() {
  return getDb()
    .select({
      id: transactions.id,
      accountId: transactions.accountId,
      importBatchId: transactions.importBatchId,
      date: transactions.date,
      type: transactions.type,
      amountMinor: transactions.amountMinor,
      currency: transactions.currency,
      note: transactions.note,
      externalRef: transactions.externalRef,
    })
    .from(transactions)
    .where(and(isNotNull(transactions.importBatchId), isNull(transactions.voidedAt)))
    .orderBy(transactions.date, transactions.id)
    .all();
}
