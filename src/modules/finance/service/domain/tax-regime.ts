/** Tax years on offer, slab tax and the old-versus-new regime comparison. */

import { addDays } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { listRedemptionDates } from "../../db/queries/domain/tax";
import { getMonthlyIncomeExpense } from "../../db/queries/domain/reports";
import {
  getTaxSettingsForYear,
  getTaxSlabsForYear,
  listTaxPolicyYears,
  STATUTORY_CURRENCY,
} from "../config/tax";
import { currentFiscalYear, fiscalYearOf, type FiscalYear } from "../utility/fiscal-year";
import { applyRateBps } from "../utility/units";
import { aggregateToBase, weakestConfidence, type MoneyAggregate } from "../utility/aggregate";
import type { Currency } from "../../db/schema/currency";
import type { ConfidenceLevel } from "../../db/schema/provenance";
import { statutoryAsOf, statutoryRates, type StatutoryFxContext } from "./tax-statutory-fx";
import { get80cUtilization, get80dUtilization } from "./tax-deductions";

/** FYs worth offering in a tax FY picker: the current FY, every FY with a redemption, and every FY with its own tax settings/slabs — newest first. */
export function listTaxFiscalYears(): string[] {
  const labels = new Set<string>([
    currentFiscalYear().label,
    ...listRedemptionDates().map((d) => fiscalYearOf(d).label),
    ...listTaxPolicyYears(),
  ]);
  return [...labels].sort().reverse();
}

/**
 * Progressive slab tax, exact in integers: the amount falling in each bracket
 * is an integer paise figure and each bracket's tax is that figure times the
 * bracket's basis points. The open-ended top bracket is bounded by the taxable
 * amount itself rather than by `Infinity`, so no non-integer ever enters.
 */
function computeSlabTaxMinor(
  taxableIncomeMinor: number,
  slabs: readonly { uptoAmountMinor: number | null; rateBps: number }[],
): number {
  let taxMinor = 0;
  let lowerBoundMinor = 0;
  for (const slab of slabs) {
    if (taxableIncomeMinor <= lowerBoundMinor) break;
    const upperBoundMinor = slab.uptoAmountMinor ?? taxableIncomeMinor;
    const taxableInBracketMinor = Math.min(taxableIncomeMinor, upperBoundMinor) - lowerBoundMinor;
    taxMinor += applyRateBps(taxableInBracketMinor, slab.rateBps);
    lowerBoundMinor = upperBoundMinor;
  }
  return taxMinor;
}

export interface RegimeComparison {
  fiscalYear: FiscalYear;
  policyFiscalYear: string;
  /** Always INR: every `*Minor` figure below is statutory INR paise. */
  currency: Currency;
  /** The FY's income converted to INR, carrying the rate used per currency. */
  income: MoneyAggregate;
  eightyCUsedMinor: number;
  eightyDUsedMinor: number;
  oldRegimeTaxMinor: number;
  newRegimeTaxMinor: number;
  betterRegime: "old" | "new";
  savingsMinor: number;
  /** False when any income or deduction currency had no resolvable rate — the
   * comparison is then computed on only what converted. */
  complete: boolean;
  confidence: ConfidenceLevel;
  reason: string;
}

/**
 * Old vs. new regime, computed from the FY's actual income + 80C/80D
 * utilization against that FY's editable slabs/rates — not a
 * generic rule of thumb. Section 87A is modeled as a flat cutoff (no
 * marginal relief above the threshold). See docs/prd/finance/tax-planning.md.
 *
 * Income arrives per month *per currency*, so it is aggregated into statutory
 * INR before it meets a slab boundary; a currency that could not be converted
 * leaves the comparison `complete: false` rather than being treated as rupees.
 */
export function getRegimeComparison(
  fy: FiscalYear = currentFiscalYear(),
  fx?: StatutoryFxContext,
): RegimeComparison {
  const settings = getTaxSettingsForYear(fy.label);
  // getMonthlyIncomeExpense takes an exclusive end date.
  const trend = getMonthlyIncomeExpense(fy.start, addDays(fy.end, 1));
  const incomeByCurrency = new Map<Currency, number>();
  for (const row of trend) {
    incomeByCurrency.set(row.currency, (incomeByCurrency.get(row.currency) ?? 0) + row.incomeMinor);
  }
  const asOf = statutoryAsOf(fy, fx);
  const income = aggregateToBase(incomeByCurrency, {
    baseCurrency: STATUTORY_CURRENCY,
    asOf,
    rates: statutoryRates(asOf, fx),
  });

  const eightyC = get80cUtilization(fy, fx);
  const eightyD = get80dUtilization(fy, fx);
  const eightyCUsedMinor = Math.min(eightyC.used.baseMinor, settings.eightyCLimitMinor);
  const eightyDUsedMinor = Math.min(eightyD.used.baseMinor, settings.eightyDLimitMinor);

  const oldTaxableIncomeMinor = Math.max(
    0,
    income.baseMinor - settings.standardDeductionOldMinor - eightyCUsedMinor - eightyDUsedMinor,
  );
  const newTaxableIncomeMinor = Math.max(0, income.baseMinor - settings.standardDeductionNewMinor);

  const oldSlabs = getTaxSlabsForYear(fy.label, "old");
  const newSlabs = getTaxSlabsForYear(fy.label, "new");

  const oldSlabTaxMinor =
    oldTaxableIncomeMinor <= settings.rebate87aThresholdOldMinor
      ? 0
      : computeSlabTaxMinor(oldTaxableIncomeMinor, oldSlabs);
  const newSlabTaxMinor =
    newTaxableIncomeMinor <= settings.rebate87aThresholdNewMinor
      ? 0
      : computeSlabTaxMinor(newTaxableIncomeMinor, newSlabs);
  // Cess is a surcharge on the slab tax, so it is a bps application to an
  // integer paise figure rather than a float multiplier on the total.
  const oldRegimeTaxMinor = oldSlabTaxMinor + applyRateBps(oldSlabTaxMinor, settings.cessBps);
  const newRegimeTaxMinor = newSlabTaxMinor + applyRateBps(newSlabTaxMinor, settings.cessBps);

  const betterRegime = oldRegimeTaxMinor <= newRegimeTaxMinor ? "old" : "new";
  const deductionsMinor = eightyCUsedMinor + eightyDUsedMinor + settings.standardDeductionOldMinor;
  const reason =
    betterRegime === "old"
      ? `Your ${formatMoney({ minor: deductionsMinor, currency: STATUTORY_CURRENCY }, { wholeUnits: true })} in deductions outweighs the new regime's lower slab rates.`
      : `The new regime's lower slab rates beat the old regime even after your 80C/80D deductions.`;

  return {
    fiscalYear: fy,
    policyFiscalYear: settings.fiscalYear,
    currency: STATUTORY_CURRENCY,
    income,
    eightyCUsedMinor,
    eightyDUsedMinor,
    oldRegimeTaxMinor,
    newRegimeTaxMinor,
    betterRegime,
    savingsMinor: Math.abs(oldRegimeTaxMinor - newRegimeTaxMinor),
    complete: income.complete && eightyC.used.complete && eightyD.used.complete,
    confidence: weakestConfidence([
      income.confidence,
      eightyC.used.confidence,
      eightyD.used.confidence,
    ]),
    reason,
  };
}
