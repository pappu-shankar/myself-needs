import { and, eq, gte, inArray, lt, ne, sql } from "drizzle-orm";
import { getDb } from "@/modules/core/db/client";
import { transactions } from "../../schema/domain/transactions";
import { categories } from "../../schema/domain/categories";
import { investmentCashFlows } from "../../schema/domain/investment-cash-flows";
import type { Currency } from "../../schema/currency";
import type { CashFlowType } from "../../../types";
import { live } from "../lifecycle";

/**
 * Grouped sums behind the cash-flow statement and wealth attribution. Every one
 * covers [startDate, endDate), skips voided rows and returns per-currency minor
 * units — nothing here converts.
 */

function inPeriod(startDate: string, endDate: string) {
  return and(
    gte(transactions.date, startDate),
    lt(transactions.date, endDate),
    live(transactions.voidedAt),
  );
}

/** Income and expense totals; transfers are never either. */
export function sumIncomeExpenseByCurrency(startDate: string, endDate: string) {
  return getDb()
    .select({
      type: transactions.type,
      currency: transactions.currency,
      totalMinor: sql<number>`SUM(${transactions.amountMinor})`.mapWith(Number),
    })
    .from(transactions)
    .where(and(ne(transactions.type, "transfer"), inPeriod(startDate, endDate)))
    .groupBy(transactions.type, transactions.currency)
    .all();
}

/** The same, split by whether the category is flagged as tax. */
export function sumIncomeExpenseByTaxFlag(startDate: string, endDate: string) {
  return getDb()
    .select({
      type: transactions.type,
      isTax: sql<number>`COALESCE(${categories.isTax}, 0)`.mapWith(Number),
      currency: transactions.currency,
      totalMinor: sql<number>`SUM(${transactions.amountMinor})`.mapWith(Number),
    })
    .from(transactions)
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .where(and(ne(transactions.type, "transfer"), inPeriod(startDate, endDate)))
    .groupBy(transactions.type, categories.isTax, transactions.currency)
    .all();
}

export function sumInvestmentFlowsByType(
  flowTypes: readonly CashFlowType[],
  startDate: string,
  endDate: string,
) {
  return getDb()
    .select({
      flowType: investmentCashFlows.flowType,
      currency: investmentCashFlows.currency,
      totalMinor: sql<number>`SUM(${investmentCashFlows.amountMinor})`.mapWith(Number),
    })
    .from(investmentCashFlows)
    .where(
      and(
        inArray(investmentCashFlows.flowType, [...flowTypes]),
        gte(investmentCashFlows.date, startDate),
        lt(investmentCashFlows.date, endDate),
        live(investmentCashFlows.voidedAt),
      ),
    )
    .groupBy(investmentCashFlows.flowType, investmentCashFlows.currency)
    .all();
}

/** Money moved into these accounts by transfer, in the destination leg's own
 * currency and amount. */
export function sumTransfersInto(accountIds: number[], startDate: string, endDate: string) {
  const currency = sql<Currency>`COALESCE(${transactions.toCurrency}, ${transactions.currency})`;
  return getDb()
    .select({
      currency,
      totalMinor:
        sql<number>`SUM(COALESCE(${transactions.toAmountMinor}, ${transactions.amountMinor}))`.mapWith(
          Number,
        ),
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.type, "transfer"),
        inArray(transactions.toAccountId, accountIds),
        inPeriod(startDate, endDate),
      ),
    )
    .groupBy(sql`COALESCE(${transactions.toCurrency}, ${transactions.currency})`)
    .all();
}

/** Income recorded directly against these accounts. */
export function sumIncomeOn(accountIds: number[], startDate: string, endDate: string) {
  return getDb()
    .select({
      currency: transactions.currency,
      totalMinor: sql<number>`SUM(${transactions.amountMinor})`.mapWith(Number),
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.type, "income"),
        inArray(transactions.accountId, accountIds),
        inPeriod(startDate, endDate),
      ),
    )
    .groupBy(transactions.type, transactions.currency)
    .all();
}
