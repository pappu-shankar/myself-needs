/** Capital gains lot matching: FIFO gains per disposal, holding-period tests
 * and the shapes the estimate reports. */

import { addMonths } from "@/lib/dates";
import { STATUTORY_CURRENCY } from "../config/tax";
import type { FiscalYear } from "../utility/fiscal-year";
import type { InvestmentType } from "../../types";
import type { ConfidenceShare } from "../utility/aggregate";
import type { Currency } from "../../db/schema/currency";
import type { ConfidenceLevel } from "../../db/schema/provenance";
import { matchHistory, type LedgerEvent } from "./lots";

export const EQUITY_RATE_TYPES = new Set<InvestmentType>(["equity", "mutual_fund_domestic"]);

/** A cash flow already restated in statutory INR paise. */
export interface StatutoryFlow {
  date: string;
  amountMinor: number;
  /** Units bought (+) or sold (−), scaled by `UNITS_SCALE`. Null on a flow
   * that moved no units (a dividend) and on legacy rows recorded before units
   * were tracked — see `computeFifoGains` for what that costs. */
  unitsScaled: number | null;
  flowType: string;
  confidence: ConfidenceLevel;
}

/** A non-INR flow restated in INR, and the rate that did it. */
export interface StatutoryConversion {
  holdingId: number;
  /** Each flow converts at its own date's rate — that is what the Act asks of
   * a cost basis and of proceeds, and it is possible here because a cash flow
   * carries its own date (unlike the bulk per-currency deduction subtotals). */
  date: string;
  currency: Currency;
  minor: number;
  /** The same amount in INR paise. */
  inrMinor: number;
  /** Display only — never arithmetic. */
  rateScaled: number;
  rateDate: string;
  rateSource: string;
}

/** A flow whose currency had no resolvable rate on its own date. */
export interface UnconvertedFlow {
  holdingId: number;
  holdingName: string;
  date: string;
  currency: Currency;
  minor: number;
}

export interface GainEvent {
  holdingId: number;
  holdingName: string;
  /** The matched lot's date — this is what decides long vs. short term. */
  acquisitionDate: string;
  redemptionDate: string;
  /** Statutory INR paise. **Signed** — negative is a real capital loss, which
   * the previous amount-matching model could not produce. */
  gainMinor: number;
  /** The two halves the gain is the difference of, so a figure can be checked
   * rather than taken on trust. */
  costBasisMinor: number;
  proceedsMinor: number;
  /** Units disposed of, scaled by `UNITS_SCALE`. */
  unitsScaled: number;
  currency: Currency;
  isLongTerm: boolean;
  category: "equity" | "other";
  /** Weakest confidence of the two flows the gain is derived from. */
  confidence: ConfidenceLevel;
}

/**
 * FIFO-matches each sale against the oldest unsold purchase lots, **by units**,
 * and reports the signed gain.
 *
 * This replaced an amount-matching model that drew proceeds down against cost
 * and counted only the excess as gain. That model could not express a capital
 * loss at all — a sale below its cost basis registered as a zero-gain event —
 * which made loss harvesting invisible and overstated taxable gains. The
 * matching engine itself lives in `lots.ts`, pure and database-free.
 *
 * A flow with no recorded units cannot be matched. Rather than guessing a unit
 * count from the amount — which would fabricate a cost basis — such a flow is
 * returned as unmatched, and the estimate says it is incomplete. Legacy rows
 * entered before units were tracked fall in this bucket, so the user is told
 * which holdings need their history completed instead of being shown a figure
 * computed from invented data.
 */
export function computeFifoGains(
  holdingId: number,
  holdingName: string,
  flows: readonly StatutoryFlow[],
  ltcgThresholdMonths: number,
  category: "equity" | "other",
  unmatched: UnmatchedDisposal[],
): GainEvent[] {
  const events: LedgerEvent[] = [];
  for (const flow of flows) {
    const isDisposal = flow.flowType === "redemption";
    // A purchase is money out (negative), a disposal money in. Units carry the
    // direction for the matcher, so both are passed as positive amounts.
    if (flow.unitsScaled === null || flow.unitsScaled === 0) {
      if (isDisposal && flow.amountMinor > 0) {
        unmatched.push({
          holdingId,
          holdingName,
          date: flow.date,
          proceedsMinor: flow.amountMinor,
          reason: "no_units_recorded",
        });
      }
      continue;
    }
    events.push({
      date: flow.date,
      unitsScaled: flow.unitsScaled,
      amountMinor: Math.abs(flow.amountMinor),
      confidence: flow.confidence,
      consumesLots: isDisposal,
    });
  }

  const result = matchHistory(events);
  if (result.unmatchedUnitsScaled > 0) {
    unmatched.push({
      holdingId,
      holdingName,
      date: null,
      proceedsMinor: result.unmatchedProceedsMinor,
      reason: "units_exceed_lots",
    });
  }

  return result.matches.map((match) => ({
    holdingId,
    holdingName,
    acquisitionDate: match.acquisitionDate,
    redemptionDate: match.saleDate,
    gainMinor: match.gainMinor,
    costBasisMinor: match.costBasisMinor,
    proceedsMinor: match.proceedsMinor,
    unitsScaled: match.unitsScaled,
    currency: STATUTORY_CURRENCY,
    isLongTerm: isLongTermHolding(match.acquisitionDate, match.saleDate, ltcgThresholdMonths),
    category,
    confidence: match.confidence,
  }));
}

/**
 * A disposal the matcher could not account for.
 *
 * Surfaced rather than swallowed: both reasons mean the recorded history is
 * incomplete, and a gains figure that quietly omitted the sale would read as a
 * complete one.
 */
export interface UnmatchedDisposal {
  holdingId: number;
  holdingName: string;
  /** The sale's date, or null when the shortfall is across the whole history. */
  date: string | null;
  proceedsMinor: number;
  reason:
    | /** The sale recorded no unit count, so there is no basis to match it to. */ "no_units_recorded"
    | /** More units were sold than were ever bought. */ "units_exceed_lots";
}

/**
 * Income-tax Act s.2(42A): an asset is short-term if held for "not more than"
 * the threshold (12 months for listed equity / equity MFs, 24 for the rest
 * under current rules), so long-term means held for MORE than the threshold.
 * Day-exact, with calendar-month arithmetic that clamps to month end: bought
 * 2024-03-15 → long-term from 2025-03-16; bought 2024-02-29 → long-term from
 * 2025-03-01 (2024-02-29 + 12 months = 2025-02-28).
 */
export function isLongTermHolding(
  buyDate: string,
  sellDate: string,
  thresholdMonths: number,
): boolean {
  return sellDate > addMonths(buyDate, thresholdMonths);
}

export interface CapitalGainsEstimate {
  fiscalYear: FiscalYear;
  /** The FY whose settings supplied the thresholds/rates/exemption. */
  policyFiscalYear: string;
  /** Always INR: every `*Minor` figure below is statutory INR paise. */
  currency: Currency;
  events: GainEvent[];
  ltcgEquityMinor: number;
  stcgEquityMinor: number;
  ltcgOtherMinor: number;
  stcgOtherMinor: number;
  equityLtcgExemptionMinor: number;
  taxEquityLtcgMinor: number;
  taxEquityStcgMinor: number;
  taxOtherMinor: number;
  totalTaxMinor: number;
  /** Total net loss across the buckets that are negative, as a positive
   * figure — the amount available for set-off. Zero when nothing lost. */
  netLossMinor: number;
  /** Every non-INR flow that fed these figures, with the rate used for it, in
   * date order — this is an audit trail, and a trail is read chronologically. */
  conversions: StatutoryConversion[];
  /** Flows left out because no rate resolved on their date. They are dropped
   * rather than converted at a guessed rate, so the estimate is short by
   * whatever they would have contributed — which is what `complete` says. */
  unconverted: UnconvertedFlow[];
  /** Disposals the FIFO matcher could not account for, for the same reason:
   * reported, not swallowed. */
  unmatched: UnmatchedDisposal[];
  complete: boolean;
  confidence: ConfidenceLevel;
  confidenceMix: ConfidenceShare[];
}
