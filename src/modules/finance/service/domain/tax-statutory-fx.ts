import { todayIso } from "@/lib/dates";
import { listFxRatesAsOf } from "../../db/queries/config/fx-rates";
import type { FiscalYear } from "../utility/fiscal-year";
import type { FxRate } from "../utility/fx";

/**
 * Tax is computed in statutory INR paise, not in the user's base currency
 * (decision 15): a ₹1.5 L 80C ceiling or a ₹12.5 L slab boundary is set by the
 * Finance Act and does not move when someone switches their reports to USD.
 * So money arriving in another currency is converted *into* INR before it
 * meets a statutory figure, and every such conversion is reported back with
 * the rate it used. Nothing here ever assumes a foreign amount is rupees, and
 * nothing falls back to a 1:1 rate: a currency with no resolvable rate is left
 * out and the result says it is incomplete.
 */
export interface StatutoryFxContext {
  /** Overrides the vault's stored rate series — for tests and for a what-if at
   * a hypothetical rate. Omit it and the rates come from `finance_fx_rates`. */
  rates?: readonly FxRate[];
  /** The date rates are read as of, for the figures that can only be converted
   * in bulk. Defaults to the FY's close, or today for an FY still running. */
  asOf?: string;
}

/**
 * Per-currency subtotals arrive from the query layer without their own dates,
 * so they convert at one date: the FY's close, which is when the statutory
 * year is assessed. For an FY still in progress that date hasn't happened, and
 * reading rates "as of" the future would mark every rate stale, so today binds
 * instead.
 */
export function statutoryAsOf(fy: FiscalYear, fx?: StatutoryFxContext): string {
  if (fx?.asOf) return fx.asOf;
  const today = todayIso();
  return fy.end < today ? fy.end : today;
}

export function statutoryRates(asOf: string, fx?: StatutoryFxContext): readonly FxRate[] {
  return fx?.rates ?? listFxRatesAsOf(asOf);
}
