/** Figures for the Today page's seven-day summary. Read-only. */

import { addDays } from "@/lib/dates";
import { getMonthlyIncomeExpense } from "../../db/queries/domain/reports";
import { listHoldings } from "../../db/queries/domain/investments";
import type { Currency } from "../../db/schema/currency";
import { aggregateToBase } from "../utility/aggregate";
import { resolveConversionBasis, type BaseConversionOptions } from "./accounts";
import { loadHoldingLedger } from "./ledger";

/** Both ends included. */
interface DateWindow {
  from: string;
  to: string;
}

function expenseByCurrency(from: string, endExclusive: string): Map<Currency, number> {
  const totals = new Map<Currency, number>();
  for (const row of getMonthlyIncomeExpense(from, endExclusive)) {
    if (row.expenseMinor === 0) continue;
    totals.set(row.currency, (totals.get(row.currency) ?? 0) + row.expenseMinor);
  }
  return totals;
}

/**
 * Spending in each window, in the base currency; null where a currency has no
 * rate, because a short total would read as spending less.
 */
export function getExpenseTotalsByWindow(
  windows: readonly DateWindow[],
  options: BaseConversionOptions = {},
): { baseCurrency: Currency; totalsMinor: (number | null)[]; hasEarlierSpend: boolean } {
  const basis = resolveConversionBasis(options);
  const totalsMinor = windows.map(({ from, to }) => {
    const total = aggregateToBase(expenseByCurrency(from, addDays(to, 1)), basis);
    return total.complete ? total.baseMinor : null;
  });
  const oldest = windows.map((w) => w.from).sort()[0];
  return {
    baseCurrency: basis.baseCurrency,
    totalsMinor,
    hasEarlierSpend: oldest !== undefined && expenseByCurrency("0000-01-01", oldest).size > 0,
  };
}

/** Money put into goal-linked holdings within the window, and how many goals got some. */
export function getGoalContributions(
  { from, to }: DateWindow,
  options: BaseConversionOptions = {},
): { baseCurrency: Currency; totalMinor: number | null; goalCount: number } {
  const basis = resolveConversionBasis(options);
  const { flowsByHolding } = loadHoldingLedger();
  const byCurrency = new Map<Currency, number>();
  const goals = new Set<number>();
  for (const holding of listHoldings()) {
    if (holding.linkedGoalId === null) continue;
    for (const flow of flowsByHolding.get(holding.id) ?? []) {
      if (flow.flowType !== "contribution" || flow.date < from || flow.date > to) continue;
      // Money put in is stored negative.
      const currency = flow.currency as Currency;
      byCurrency.set(currency, (byCurrency.get(currency) ?? 0) + Math.abs(flow.amountMinor));
      goals.add(holding.linkedGoalId);
    }
  }
  const total = aggregateToBase(byCurrency, basis);
  return {
    baseCurrency: basis.baseCurrency,
    totalMinor: total.complete ? total.baseMinor : null,
    goalCount: goals.size,
  };
}
