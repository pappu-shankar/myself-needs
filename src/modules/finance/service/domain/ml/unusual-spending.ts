import { addMonths, monthKey, parseIsoDate, startOfMonth, todayIso } from "@/lib/dates";
import { formatMoney, toMinor } from "@/lib/format";
import { listExpenseAmounts, listMonthlyExpenseByCategory } from "../../../db/queries/domain/ml";

/**
 * Unusual spending: this month against the same category's last six full
 * months, judged with the median and the median absolute deviation (MAD).
 *
 * Median and MAD rather than mean and standard deviation because one big month
 * (a holiday, a laptop) would otherwise raise the bar so far that the next big
 * month passes unnoticed. Amounts are compared only within one currency; a
 * dollar month is never measured against a rupee baseline.
 */

const BASELINE_MONTHS = 6;
/** Months with spending needed before a category has a "usual" at all. */
const MIN_ACTIVE_MONTHS = 3;
/** Past transactions needed before one can be called unusually large. */
const MIN_TRANSACTIONS = 5;
/** Robust z-score cut-offs. A single purchase is noisier than a month's total. */
const MONTH_K = 3;
const TRANSACTION_K = 4;
/** MAD scaled to estimate a standard deviation for normally distributed data. */
const MAD_SCALE = 1.4826;
/** A spread floor as a share of the median, so a perfectly steady category
 * (MAD of zero) is not flagged for a one-rupee rise. */
const MIN_SPREAD_SHARE = 0.1;
/** Also needed: this much above the median, relatively and absolutely. */
const MIN_MONTH_RISE = 0.25;
const MIN_TRANSACTION_MULTIPLE = 3;
/** Smallest difference worth mentioning, in major units of the currency. */
const MIN_DIFFERENCE_MAJOR: Record<string, number> = { INR: 1000, JPY: 3000 };
const DEFAULT_MIN_DIFFERENCE_MAJOR = 25;

export interface MonthlyCategoryTotal {
  categoryId: number;
  categoryName: string;
  currency: string;
  /** `YYYY-MM` */
  month: string;
  totalMinor: number;
}

export interface CategoryExpense {
  id: number;
  categoryId: number;
  currency: string;
  date: string;
  amountMinor: number;
}

export interface UnusualSpendingFlag {
  kind: "month" | "transaction";
  categoryId: number;
  categoryName: string;
  currency: string;
  /** This month's total, or the single transaction's amount. */
  amountMinor: number;
  usualMinor: number;
  transactionId: number | null;
  /** One plain sentence, e.g. "₹12,400 on Dining this month vs a usual ₹6,000". */
  why: string;
}

function median(sorted: readonly number[]): number {
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Median and a spread that is never zero for a non-zero median. */
function baseline(values: readonly number[]): { median: number; spread: number } {
  const m = median([...values].sort((a, b) => a - b));
  const mad = median(values.map((v) => Math.abs(v - m)).sort((a, b) => a - b));
  return { median: m, spread: Math.max(MAD_SCALE * mad, MIN_SPREAD_SHARE * m) };
}

function minDifferenceMinor(currency: string): number {
  return toMinor(MIN_DIFFERENCE_MAJOR[currency] ?? DEFAULT_MIN_DIFFERENCE_MAJOR, currency);
}

const money = (minor: number, currency: string) =>
  formatMoney({ minor: Math.round(minor), currency }, { wholeUnits: true });

const shortDate = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });

interface Group {
  categoryId: number;
  categoryName: string;
  currency: string;
  months: Map<string, number>;
  past: number[];
  current: CategoryExpense[];
}

/**
 * Flags, most unusual first, at most one per category and currency. `today`
 * fixes "this month"; the baseline is the six full months before it.
 */
export function detectUnusualSpending(input: {
  today: string;
  monthly: readonly MonthlyCategoryTotal[];
  expenses: readonly CategoryExpense[];
}): UnusualSpendingFlag[] {
  const thisMonth = monthKey(input.today);
  const baselineMonths = Array.from({ length: BASELINE_MONTHS }, (_, i) =>
    monthKey(addMonths(startOfMonth(input.today), i - BASELINE_MONTHS)),
  );
  const inBaseline = new Set(baselineMonths);

  const groups = new Map<string, Group>();
  const group = (categoryId: number, currency: string, categoryName = "") => {
    const key = `${categoryId}:${currency}`;
    let g = groups.get(key);
    if (!g) {
      g = { categoryId, categoryName, currency, months: new Map(), past: [], current: [] };
      groups.set(key, g);
    }
    if (categoryName) g.categoryName = categoryName;
    return g;
  };
  for (const row of input.monthly) {
    group(row.categoryId, row.currency, row.categoryName).months.set(row.month, row.totalMinor);
  }
  for (const row of input.expenses) {
    const month = monthKey(row.date);
    if (month === thisMonth) group(row.categoryId, row.currency).current.push(row);
    else if (inBaseline.has(month)) group(row.categoryId, row.currency).past.push(row.amountMinor);
  }

  const flags: Array<UnusualSpendingFlag & { severity: number }> = [];
  for (const g of groups.values()) {
    // Zero-fill from the first month with spending: a quiet month is part of
    // the usual, but the months before the category existed are not.
    const first = baselineMonths.findIndex((m) => (g.months.get(m) ?? 0) > 0);
    if (first < 0) continue;
    const totals = baselineMonths.slice(first).map((m) => g.months.get(m) ?? 0);
    if (totals.filter((t) => t > 0).length < MIN_ACTIVE_MONTHS) continue;
    const minDiff = minDifferenceMinor(g.currency);
    const candidates: Array<UnusualSpendingFlag & { severity: number }> = [];

    const month = baseline(totals);
    const spent = g.months.get(thisMonth) ?? 0;
    if (
      month.median > 0 &&
      spent > month.median + MONTH_K * month.spread &&
      spent - month.median >= Math.max(minDiff, MIN_MONTH_RISE * month.median)
    ) {
      candidates.push({
        kind: "month",
        categoryId: g.categoryId,
        categoryName: g.categoryName,
        currency: g.currency,
        amountMinor: spent,
        usualMinor: Math.round(month.median),
        transactionId: null,
        why: `${money(spent, g.currency)} on ${g.categoryName} this month vs a usual ${money(month.median, g.currency)}`,
        severity: (spent - month.median) / month.median,
      });
    }

    if (g.past.length >= MIN_TRANSACTIONS && g.current.length > 0) {
      const each = baseline(g.past);
      const largest = g.current.reduce((a, b) => (b.amountMinor > a.amountMinor ? b : a));
      const amount = largest.amountMinor;
      if (
        each.median > 0 &&
        amount > each.median + TRANSACTION_K * each.spread &&
        amount >= MIN_TRANSACTION_MULTIPLE * each.median &&
        amount - each.median >= minDiff
      ) {
        const day = shortDate.format(parseIsoDate(largest.date));
        candidates.push({
          kind: "transaction",
          categoryId: g.categoryId,
          categoryName: g.categoryName,
          currency: g.currency,
          amountMinor: amount,
          usualMinor: Math.round(each.median),
          transactionId: largest.id,
          why: `${money(amount, g.currency)} on ${g.categoryName} on ${day} vs a usual ${money(each.median, g.currency)} per purchase`,
          severity: (amount - each.median) / each.median,
        });
      }
    }

    // One big purchase usually trips both checks; say it once, the louder way.
    const loudest = candidates.sort((a, b) => b.severity - a.severity)[0];
    if (loudest) flags.push(loudest);
  }

  return flags
    .sort((a, b) => b.severity - a.severity)
    .map(({ severity: _severity, ...flag }) => flag);
}

/** This vault's unusual spending as of today (empty when history is too short). */
export function getUnusualSpending(today: string = todayIso()): UnusualSpendingFlag[] {
  const start = startOfMonth(addMonths(startOfMonth(today), -BASELINE_MONTHS));
  const end = startOfMonth(addMonths(startOfMonth(today), 1));
  return detectUnusualSpending({
    today,
    monthly: listMonthlyExpenseByCategory(start, end),
    expenses: listExpenseAmounts(start, end),
  });
}
