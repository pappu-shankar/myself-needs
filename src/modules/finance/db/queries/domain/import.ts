import { and, desc, eq, inArray, isNotNull, isNull, or, sql } from "drizzle-orm";
import { getDb } from "@/modules/core/db/client";
import { importBatches } from "../../schema/domain/import-batches";
import { categoryMappings } from "../../schema/domain/category-mappings";
import { columnMappings } from "../../schema/domain/column-mappings";
import { transactions } from "../../schema/domain/transactions";

export type NewImportBatch = typeof importBatches.$inferInsert;

/** SQLite's `IN` clause has a variable limit; chunk large arrays. */
const CHUNK = 500;

// ---------------------------------------------------------------------------
// Import batches
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Category mappings (learned auto-categorization)
// ---------------------------------------------------------------------------

export function getCategoryMapping(normalizedPayee: string) {
  return getDb()
    .select({ categoryId: categoryMappings.categoryId, hitCount: categoryMappings.hitCount })
    .from(categoryMappings)
    .where(eq(categoryMappings.normalizedPayee, normalizedPayee))
    .get();
}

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

// ---------------------------------------------------------------------------
// Column mappings (remembered CSV layouts)
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Deduplication
// ---------------------------------------------------------------------------

/**
 * Non-voided ledger rows on the given dates that move money in or out of the
 * account, signed from that account's point of view. Voided rows are left out so
 * a voided import does not block importing the same row again.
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
  }> = [];

  for (let i = 0; i < unique.length; i += CHUNK) {
    const rows = getDb()
      .select({
        date: transactions.date,
        type: transactions.type,
        accountId: transactions.accountId,
        amountMinor: transactions.amountMinor,
        toAmountMinor: transactions.toAmountMinor,
        note: transactions.note,
        externalRef: transactions.externalRef,
      })
      .from(transactions)
      .where(
        and(
          or(eq(transactions.accountId, accountId), eq(transactions.toAccountId, accountId)),
          inArray(transactions.date, unique.slice(i, i + CHUNK)),
          isNull(transactions.voidedAt),
        ),
      )
      .all();

    for (const row of rows) {
      const incoming = row.type === "income" || row.accountId !== accountId;
      const amount =
        row.accountId !== accountId ? (row.toAmountMinor ?? row.amountMinor) : row.amountMinor;
      movements.push({
        date: row.date,
        signedAmountMinor: incoming ? amount : -amount,
        description: row.note ?? "",
        externalRef: row.externalRef,
        isTransfer: row.type === "transfer",
      });
    }
  }

  return movements;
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
