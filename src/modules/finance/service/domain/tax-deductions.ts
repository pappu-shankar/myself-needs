/** 80C and 80D deduction use for a fiscal year, in statutory INR. */

import {
  get80cHoldingContributionsByCurrency,
  getInsurancePremiumsPaidByCurrency,
} from "../../db/queries/domain/tax";
import { getTaxSettingsForYear, STATUTORY_CURRENCY } from "../config/tax";
import { currentFiscalYear, type FiscalYear } from "../utility/fiscal-year";
import { aggregateToBase, mergeByCurrency, type MoneyAggregate } from "../utility/aggregate";
import type { Currency } from "../../db/schema/currency";
import { statutoryAsOf, statutoryRates, type StatutoryFxContext } from "./tax-statutory-fx";

export interface DeductionUtilization {
  /** What was contributed, in statutory INR paise, carrying the rate used for
   * each contributing currency. `used.complete === false` means a currency had
   * no resolvable rate, so `used.baseMinor` is short by that currency. */
  used: MoneyAggregate;
  /** The statutory ceiling, INR paise. */
  limitMinor: number;
  /** Always INR — see the module docstring. */
  currency: Currency;
  /** The FY whose settings supplied `limitMinor` (an earlier FY when this one has none of its own). */
  policyFiscalYear: string;
}

function statutoryDeduction(
  byCurrency: ReadonlyMap<Currency, number>,
  limitMinor: number,
  policyFiscalYear: string,
  fy: FiscalYear,
  fx?: StatutoryFxContext,
): DeductionUtilization {
  const asOf = statutoryAsOf(fy, fx);
  return {
    used: aggregateToBase(byCurrency, {
      baseCurrency: STATUTORY_CURRENCY,
      asOf,
      rates: statutoryRates(asOf, fx),
    }),
    limitMinor,
    currency: STATUTORY_CURRENCY,
    policyFiscalYear,
  };
}

/** 80C contributions + 80C-eligible premiums paid within the FY, against that FY's limit. */
export function get80cUtilization(
  fy: FiscalYear = currentFiscalYear(),
  fx?: StatutoryFxContext,
): DeductionUtilization {
  const settings = getTaxSettingsForYear(fy.label);
  const byCurrency = mergeByCurrency(
    get80cHoldingContributionsByCurrency(fy.start, fy.end),
    getInsurancePremiumsPaidByCurrency("is80cEligible", fy.start, fy.end),
  );
  return statutoryDeduction(byCurrency, settings.eightyCLimitMinor, settings.fiscalYear, fy, fx);
}

/** 80D-eligible (health) premiums paid within the FY, against that FY's limit. */
export function get80dUtilization(
  fy: FiscalYear = currentFiscalYear(),
  fx?: StatutoryFxContext,
): DeductionUtilization {
  const settings = getTaxSettingsForYear(fy.label);
  return statutoryDeduction(
    getInsurancePremiumsPaidByCurrency("is80dEligible", fy.start, fy.end),
    settings.eightyDLimitMinor,
    settings.fiscalYear,
    fy,
    fx,
  );
}
