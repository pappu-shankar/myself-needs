/** The capital gains estimate for a fiscal year, in statutory INR. */

import { todayIso } from "@/lib/dates";
import { listHoldings } from "../../db/queries/domain/investments";
import { flowsNewestFirst, loadHoldingLedger, type HoldingLedger } from "./ledger";
import { getTaxSettingsForYear, STATUTORY_CURRENCY } from "../config/tax";
import { currentFiscalYear, type FiscalYear } from "../utility/fiscal-year";
import { UNIT_PRICED_TYPES } from "../../types";
import { applyRateBps } from "../utility/units";
import { convert, type FxRate } from "../utility/fx";
import { confidenceMix, weakestConfidence } from "../utility/aggregate";
import { statutoryRates, type StatutoryFxContext } from "./tax-statutory-fx";
import {
  computeFifoGains,
  EQUITY_RATE_TYPES,
  type CapitalGainsEstimate,
  type GainEvent,
  type StatutoryConversion,
  type StatutoryFlow,
  type UnconvertedFlow,
  type UnmatchedDisposal,
} from "./capital-gains-lots";

/** Restate one holding's cash flows in INR, each at its own date's rate. */
function toStatutoryFlows(
  holding: { id: number; name: string },
  ledger: HoldingLedger,
  rates: readonly FxRate[],
  conversions: StatutoryConversion[],
  unconverted: UnconvertedFlow[],
): StatutoryFlow[] {
  const flows: StatutoryFlow[] = [];
  for (const cf of flowsNewestFirst(ledger, holding.id)) {
    if (cf.currency === STATUTORY_CURRENCY) {
      flows.push({
        date: cf.date,
        amountMinor: cf.amountMinor,
        unitsScaled: cf.unitsScaled,
        flowType: cf.flowType,
        confidence: cf.confidence,
      });
      continue;
    }
    const converted = convert(rates, cf.amountMinor, cf.currency, STATUTORY_CURRENCY, cf.date);
    if (!converted) {
      unconverted.push({
        holdingId: holding.id,
        holdingName: holding.name,
        date: cf.date,
        currency: cf.currency,
        minor: cf.amountMinor,
      });
      continue;
    }
    conversions.push({
      holdingId: holding.id,
      date: cf.date,
      currency: cf.currency,
      minor: cf.amountMinor,
      inrMinor: converted.minor,
      rateScaled: converted.rateScaled,
      rateDate: converted.rateDate,
      rateSource: converted.rateSource,
    });
    flows.push({
      date: cf.date,
      amountMinor: converted.minor,
      unitsScaled: cf.unitsScaled,
      flowType: cf.flowType,
      confidence: cf.confidence,
    });
  }
  return flows;
}

/**
 * Capital-gains estimate for one FY: FIFO runs over each unit-priced holding's
 * full cash-flow history (earlier redemptions consume earlier lots), but only
 * gains whose redemption date falls inside the FY count, and that FY's
 * thresholds, rates and equity LTCG exemption apply. See
 * docs/prd/finance/tax-planning.md.
 */
export function getCapitalGainsEstimate(
  fy: FiscalYear = currentFiscalYear(),
  fx?: StatutoryFxContext,
  ledger: HoldingLedger = loadHoldingLedger(),
): CapitalGainsEstimate {
  const settings = getTaxSettingsForYear(fy.label);
  // Each flow converts at its *own* date, and FIFO walks the whole history
  // (including flows after this FY, which consume no lot it can see), so the
  // usable set is every stored rate rather than one as-of the FY's close.
  const rates = statutoryRates(todayIso(), fx);
  const events: GainEvent[] = [];
  const conversions: StatutoryConversion[] = [];
  const unconverted: UnconvertedFlow[] = [];
  const unmatched: UnmatchedDisposal[] = [];

  for (const holding of listHoldings()) {
    if (!UNIT_PRICED_TYPES.has(holding.type)) continue;
    const category = EQUITY_RATE_TYPES.has(holding.type) ? "equity" : "other";
    const thresholdMonths =
      category === "equity"
        ? settings.equityLtcgThresholdMonths
        : settings.otherLtcgThresholdMonths;
    const flows = toStatutoryFlows(holding, ledger, rates, conversions, unconverted);
    events.push(
      ...computeFifoGains(
        holding.id,
        holding.name,
        flows,
        thresholdMonths,
        category,
        unmatched,
      ).filter((e) => e.redemptionDate >= fy.start && e.redemptionDate <= fy.end),
    );
  }
  events.sort((a, b) => a.redemptionDate.localeCompare(b.redemptionDate));

  const sum = (pred: (e: GainEvent) => boolean) =>
    events.filter(pred).reduce((s, e) => s + e.gainMinor, 0);

  const ltcgEquityMinor = sum((e) => e.category === "equity" && e.isLongTerm);
  const stcgEquityMinor = sum((e) => e.category === "equity" && !e.isLongTerm);
  const ltcgOtherMinor = sum((e) => e.category === "other" && e.isLongTerm);
  const stcgOtherMinor = sum((e) => e.category === "other" && !e.isLongTerm);

  /**
   * Tax on a bucket, never negative.
   *
   * Now that a bucket can be a net *loss* — unit-based matching made that
   * expressible — applying a rate to it straight would produce a negative tax,
   * i.e. assert a refund. A loss does not create a liability: it is set off
   * against other gains or carried forward, and neither is modelled here
   * (this is an estimate, not a filing tool — decision 25). So the tax floors
   * at zero and the loss stays visible in the bucket figure itself, which is
   * what loss harvesting needs to see.
   */
  const taxOn = (gainMinor: number, rateBps: number) =>
    applyRateBps(Math.max(0, gainMinor), rateBps);

  const taxEquityLtcgMinor = taxOn(
    ltcgEquityMinor - settings.equityLtcgExemptionMinor,
    settings.equityLtcgRateBps,
  );
  const taxEquityStcgMinor = taxOn(stcgEquityMinor, settings.equityStcgRateBps);
  const taxOtherMinor =
    taxOn(ltcgOtherMinor, settings.otherLtcgRateBps) +
    taxOn(stcgOtherMinor, settings.otherStcgRateBps);
  /** Net losses per bucket, positive numbers, for the loss-harvesting view.
   * Stated separately because a bucket figure that is negative is easy to read
   * past, and the amount available for set-off is the actionable number. */
  const netLossMinor = [ltcgEquityMinor, stcgEquityMinor, ltcgOtherMinor, stcgOtherMinor]
    .filter((v) => v < 0)
    .reduce((sum, v) => sum - v, 0);

  // A disposal the matcher could not account for leaves the estimate short in
  // the same way an unconvertible flow does, so it counts against `complete`
  // too — otherwise a figure missing a whole sale would present as whole.
  const complete = unconverted.length === 0 && unmatched.length === 0;
  return {
    fiscalYear: fy,
    policyFiscalYear: settings.fiscalYear,
    currency: STATUTORY_CURRENCY,
    events,
    ltcgEquityMinor,
    stcgEquityMinor,
    ltcgOtherMinor,
    stcgOtherMinor,
    equityLtcgExemptionMinor: settings.equityLtcgExemptionMinor,
    taxEquityLtcgMinor,
    taxEquityStcgMinor,
    taxOtherMinor,
    totalTaxMinor: taxEquityLtcgMinor + taxEquityStcgMinor + taxOtherMinor,
    netLossMinor,
    // FIFO matching walks sells against buys, so pushes land out of order.
    // Sorted here rather than at each push: one place, one guarantee.
    conversions: [...conversions].sort((a, b) => a.date.localeCompare(b.date)),
    unconverted,
    unmatched,
    complete,
    // A figure that is missing flows cannot claim the confidence of the flows
    // it did include — how much is absent is exactly what isn't known.
    confidence: complete ? weakestConfidence(events.map((e) => e.confidence)) : "unknown",
    confidenceMix: confidenceMix(
      events.map((e) => ({ confidence: e.confidence, baseMinor: e.gainMinor })),
    ),
  };
}
