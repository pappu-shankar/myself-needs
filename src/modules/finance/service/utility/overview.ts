import type { Insight, InsightSeverity } from "../domain/insights/types";

/** The arithmetic and rules behind the finance overview page. Pure. */

const SEVERITY_RANK: Record<InsightSeverity, number> = {
  critical: 4,
  action: 3,
  warning: 2,
  info: 1,
};

/** The most severe insights first; equal severities keep their order. */
export function topInsights(insights: readonly Insight[], limit = 3): Insight[] {
  return [...insights]
    .sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity])
    .slice(0, limit);
}

/** A part's size as a whole-number percentage of `whole`; "—" of nothing. */
export function sharePercent(part: number, whole: number): string {
  if (whole === 0) return "—";
  return Math.round((Math.abs(part) / whole) * 100) + "%";
}

/** (income − spent) / income, null without income. */
export function savingsRateOf(incomeMinor: number, spentMinor: number): number | null {
  return incomeMinor > 0 ? (incomeMinor - spentMinor) / incomeMinor : null;
}

type Known = { minor: number; known: boolean };

/** What was saved and what markets did over a period; null where an input is
 * unknown, so the headline never states a short figure. */
export function attributionHeadline(attr: {
  income: Known;
  spending: Known;
  tax: Known;
  investmentGain: Known;
  propertyGain: Known;
}): { savedMinor: number | null; marketsMinor: number | null } {
  return {
    savedMinor:
      attr.income.known && attr.spending.known
        ? attr.income.minor + attr.spending.minor + attr.tax.minor
        : null,
    marketsMinor: attr.investmentGain.known
      ? attr.investmentGain.minor + attr.propertyGain.minor
      : null,
  };
}

/** Which first-visit steps are done, and whether the checklist still shows. */
export function gettingStartedProgress(input: {
  accountCount: number;
  categoryCount: number;
  transactionCount: number;
  budgetCount: number;
  dismissed: boolean;
}) {
  const done = {
    accounts: input.accountCount > 0,
    categories: input.categoryCount > 0,
    transactions: input.transactionCount > 0,
    budgets: input.budgetCount > 0,
  };
  return { done, show: !input.dismissed && Object.values(done).includes(false) };
}
