import { and, desc, eq, gte, inArray, isNotNull, lt, ne, sql } from "drizzle-orm";
import { getDb } from "@/modules/core/db/client";
import { transactions } from "../../schema/domain/transactions";
import { categories } from "../../schema/domain/categories";
import { live, unarchived } from "../lifecycle";

/**
 * The open vault connection and how many rows it has changed since it opened.
 *
 * The connection object is the cache key for anything learned from this vault:
 * it exists once per open vault (or space), so a cache keyed on it can never
 * answer for another user, and it is dropped when the pool closes the vault.
 * `total_changes()` rises with every write on this connection, which makes it a
 * revision that no write path has to remember to bump.
 */
export function vaultRevision(): { key: object; revision: number } {
  const db = getDb();
  const row = db.get<{ changes: number }>(sql`SELECT total_changes() AS changes`);
  return { key: db, revision: Number(row.changes) };
}

/** Live income and expense rows with a narration, filed under a category still in use; newest first. */
export function listCategorisedNarrations(limit: number) {
  return getDb()
    .select({ note: transactions.note, categoryId: transactions.categoryId })
    .from(transactions)
    .innerJoin(categories, eq(transactions.categoryId, categories.id))
    .where(
      and(
        inArray(transactions.type, ["income", "expense"]),
        isNotNull(transactions.note),
        ne(transactions.note, ""),
        live(transactions.voidedAt),
        unarchived(categories.archivedAt),
      ),
    )
    .orderBy(desc(transactions.date), desc(transactions.id))
    .limit(limit)
    .all() as Array<{ note: string; categoryId: number }>;
}

const expenseInRange = (startDate: string, endDate: string) =>
  and(
    eq(transactions.type, "expense"),
    isNotNull(transactions.categoryId),
    gte(transactions.date, startDate),
    lt(transactions.date, endDate),
    live(transactions.voidedAt),
  );

/** Live expense totals per category, currency and `YYYY-MM` in [startDate, endDate). Months with nothing are absent. */
export function listMonthlyExpenseByCategory(startDate: string, endDate: string) {
  const month = sql<string>`substr(${transactions.date}, 1, 7)`;
  return getDb()
    .select({
      categoryId: categories.id,
      categoryName: categories.name,
      currency: transactions.currency,
      month,
      totalMinor: sql<number>`SUM(${transactions.amountMinor})`.mapWith(Number),
    })
    .from(transactions)
    .innerJoin(categories, eq(transactions.categoryId, categories.id))
    .where(expenseInRange(startDate, endDate))
    .groupBy(categories.id, transactions.currency, month)
    .all();
}

/** Individual live expense amounts in [startDate, endDate), for a per-transaction baseline. */
export function listExpenseAmounts(startDate: string, endDate: string) {
  return getDb()
    .select({
      id: transactions.id,
      categoryId: categories.id,
      currency: transactions.currency,
      date: transactions.date,
      amountMinor: transactions.amountMinor,
    })
    .from(transactions)
    .innerJoin(categories, eq(transactions.categoryId, categories.id))
    .where(expenseInRange(startDate, endDate))
    .all();
}
