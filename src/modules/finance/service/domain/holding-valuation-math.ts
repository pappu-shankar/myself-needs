/** The arithmetic behind a holding's value: units held, accrual interest and
 * scheme balances. Pure functions over ledger rows. */

import type { Currency } from "../../db/schema/currency";
import type { CashFlowType } from "../../types";
import { divRound, toSafeNumber } from "../utility/integer-math";
import { applyRateBps } from "../utility/units";
import { daysBetween } from "@/lib/dates";

// Valuation

export type LedgerFlow = {
  date: string;
  amountMinor: number;
  currency: Currency;
  flowType: CashFlowType;
  unitsScaled: number | null;
};

/**
 * Units held (scaled by `UNITS_SCALE`), given the flows up to the date of
 * interest.
 *
 * - Flows carry their own unit deltas (buys +, sells −). The holding's legacy
 *   `units_scaled` column, when set, is an opening balance that predates
 *   per-flow units — it is added on top so an older holding keeps its value
 *   while new buys and sells adjust it.
 * - A holding with neither returns `null` (unknown) — never an implied 1 unit.
 */
export function unitsHeldScaled(
  holding: { unitsScaled: number | null },
  flows: LedgerFlow[],
): number | null {
  const flowUnits = flows.filter((f) => f.unitsScaled !== null);
  if (holding.unitsScaled === null && flowUnits.length === 0) return null;
  return flowUnits.reduce((sum, f) => sum + (f.unitsScaled ?? 0), holding.unitsScaled ?? 0);
}

/** Interest for a part-year stub: `principal × rateBps × days ÷ (10000 × 365.25)`
 * in one rounding. Rounding the stub down to whole basis points first would
 * zero out a short stub entirely on a small deposit. Days are scaled by 100
 * because the year basis is fractional. */
const DAYS_PER_YEAR = 365.25;
const STUB_DENOMINATOR = BigInt(10_000 * 36_525);

/**
 * Compounds `principalMinor` from `fromDate` to `toDate` at `rateBps`,
 * annually compounded — an estimate, not a bank-exact accrual.
 *
 * Done as whole-year compounding plus a simple pro-rata stub, entirely in
 * integers, rather than `principal × (1+r)^years` in floats. Same figure for
 * a whole number of years (₹10,000 at 10% for 4 years is exactly ₹14,641),
 * and the part-year tail now lands on a whole paisa instead of drifting — an
 * FD's accrued value is a number the user reconciles against a bank page, so
 * it has to be reproducible rather than merely close.
 */
function accrueMinor(
  principalMinor: number,
  rateBps: number,
  fromDate: string,
  toDate: string,
): number {
  const days = daysBetween(fromDate, toDate);
  if (days <= 0) return principalMinor;

  const wholeYears = Math.floor(days / DAYS_PER_YEAR);
  let valueMinor = principalMinor;
  for (let year = 0; year < wholeYears; year += 1) {
    valueMinor += applyRateBps(valueMinor, rateBps);
  }

  const stubDays = days - wholeYears * DAYS_PER_YEAR;
  if (stubDays <= 0) return valueMinor;
  const stubInterest = toSafeNumber(
    divRound(
      BigInt(valueMinor) * BigInt(rateBps) * BigInt(Math.round(stubDays * 100)),
      STUB_DENOMINATOR,
    ),
    "accrueMinor",
  );
  return valueMinor + stubInterest;
}

/** Each contribution accrues on its own from its date until `untilDate` — correct for both a lump-sum FD and a drip of RD installments. */
export function computeAccrualValueMinor(
  cashFlows: { date: string; amountMinor: number }[],
  rateBps: number,
  untilDate: string,
): number {
  const grown = cashFlows
    .filter((cf) => cf.amountMinor < 0)
    .reduce((sum, cf) => sum + accrueMinor(-cf.amountMinor, rateBps, cf.date, untilDate), 0);
  const paidOut = cashFlows
    .filter((cf) => cf.amountMinor > 0)
    .reduce((sum, cf) => sum + cf.amountMinor, 0);
  return Math.max(0, grown - paidOut);
}

/** Total contributed minus total received so far — not a market valuation, just where the cash currently stands. */
export function computeNetInvestedMinor(cashFlows: { amountMinor: number }[]): number {
  return cashFlows.reduce((sum, cf) => sum - cf.amountMinor, 0);
}

/**
 * Government schemes (PPF, EPF, NSC, SSY, …) have no market price, so their
 * value is the scheme balance kept from the ledger:
 *
 *   contributions + `interest` credited − redemptions/withdrawals − maturity payout
 *
 * An `interest` flow on a govt scheme means interest *credited into* the
 * scheme (it compounds there — PPF/EPF/SSY), so it raises the balance. Interest
 * actually paid out to you (e.g. SCSS/POMIS quarterly payouts) is logged as
 * `dividend` ("interest paid out"): income received, balance unchanged.
 * See `xirrFlows` for the matching return treatment.
 */
export function computeSchemeBalanceMinor(
  cashFlows: { amountMinor: number; flowType: CashFlowType }[],
): number {
  let balanceMinor = 0;
  for (const cf of cashFlows) {
    if (cf.flowType === "contribution") balanceMinor += -cf.amountMinor;
    else if (cf.flowType === "interest") balanceMinor += Math.abs(cf.amountMinor);
    else if (cf.flowType === "redemption" || cf.flowType === "maturity")
      balanceMinor -= cf.amountMinor;
    // `dividend`: paid out to the holder — doesn't change the scheme balance.
  }
  return Math.max(0, balanceMinor);
}
