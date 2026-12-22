/** What one holding is worth today, and totals across holdings by currency. */

import {
  getLatestValuation,
  listCashFlowsForHolding,
  listHoldings,
} from "../../db/queries/domain/investments";
import type { Currency } from "../../db/schema/currency";
import type { ConfidenceLevel } from "../../db/schema/provenance";
import { UNIT_PRICED_TYPES, ACCRUAL_TYPES, type InvestmentType } from "../../types";
import { weakestConfidence } from "../utility/aggregate";
import { valueOfUnits } from "../utility/units";
import { todayIso } from "@/lib/dates";
import {
  computeAccrualValueMinor,
  computeNetInvestedMinor,
  computeSchemeBalanceMinor,
  unitsHeldScaled,
  type LedgerFlow,
} from "./holding-valuation-math";

export interface HoldingValue {
  /**
   * Value counted in totals, in `currency`'s minor units. When the value can't
   * be known (`missing` is set) this is 0 so totals stay summable — show
   * `missing` instead of the number.
   */
  currentValueMinor: number;
  /**
   * The currency `currentValueMinor` is denominated in. For a unit-priced
   * holding this is the *price's* currency, because `units × price` is
   * denominated in whatever the price was quoted in; for everything else it is
   * the holding's own currency.
   */
  currency: Currency;
  /** How `currentValueMinor` was derived — the UI labels accrual/balance/net differently from a market valuation. */
  basis: "valuation" | "accrual" | "balance" | "net_invested";
  /** Market price date for unit-priced holdings, otherwise the date valued at (maturity date once matured). */
  asOfDate: string | null;
  /** Units held as of the valuation date, scaled by `UNITS_SCALE` — unit-priced types only, null when unknown. */
  unitsScaled: number | null;
  /**
   * Why the value is unknown: `units` — a unit-priced holding with no units
   * recorded anywhere ("Add units"); `price` — no valuation recorded yet;
   * `currency` — the ledger holds flows in a currency the holding is not
   * denominated in, and summing them would be the cross-currency add the
   * currency column exists to prevent. The user fixes the flow's currency.
   */
  missing: "units" | "price" | "currency" | null;
  /** FD/RD past its maturity date with no payout recorded — valued at maturity; "Matured on … — record the payout". */
  maturedOn: string | null;
  /** Fully paid out/redeemed — worth 0 and stays that way. */
  closed: boolean;
  /**
   * How much the figure can be trusted (decision 19). A market valuation
   * carries the valuation row's own provenance; a compounded accrual or a
   * net-invested fallback is `estimated` by construction, however exact the
   * arithmetic behind it is; an unknown value is `unknown`.
   */
  confidence: ConfidenceLevel;
}

export type ValuableHolding = {
  id: number;
  type: InvestmentType;
  currency: Currency;
  unitsScaled: number | null;
  rateBps: number | null;
  maturityDate?: string | null;
};

/**
 * `currentValueMinor` per docs/prd/finance/investments.md's per-type table.
 * `asOfDate` (YYYY-MM-DD), when given, computes the value as it stood on that
 * date instead of today — used for net-worth history.
 *
 * - Unit-priced: units held on the date (sum of flow units, see
 *   `unitsHeldScaled`) × latest price on/before the date, as one exact integer
 *   product (`valueOfUnits`).
 * - FD/RD: compounded accrual from `rate_bps`, capped at `maturity_date`.
 *   Past maturity with a payout/redemption recorded → closed (0); past
 *   maturity without one → maturity value, flagged `maturedOn`. A `maturity`
 *   flow at any point (e.g. premature closure) also closes it.
 * - Govt schemes: ledger balance with credited interest (`computeSchemeBalanceMinor`).
 * - Chit funds: net cash flow to date.
 */
/**
 * Preloaded ledger data, so a caller valuing many holdings over many dates can
 * read the database once instead of twice per holding per date.
 *
 * `getNetWorthTrend(12)` was issuing about 757 queries at 30 holdings — a month
 * loop around a holding loop, each holding costing a cash-flow query and a
 * valuation query. The valuation *rules* are per-type and long, so they are not
 * duplicated for the batched path; the data access is injected instead, which
 * keeps one implementation of what a holding is worth.
 *
 * Both lists must be the holding's **full** history. Filtering to the as-of
 * date happens here, so one preload serves every month in a trend.
 */
export interface PreloadedValuation {
  date: string;
  priceScaled: number;
  priceCurrency: Currency;
  /** A valuation's own provenance confidence, which the holding's value
   * inherits — so the batched path cannot quietly report a stronger
   * confidence than the per-holding one. */
  confidence: ConfidenceLevel;
}

export interface HoldingLedgerSource {
  flowsByHolding: ReadonlyMap<number, LedgerFlow[]>;
  valuationsByHolding: ReadonlyMap<number, PreloadedValuation[]>;
}

export function getHoldingValue(
  holding: ValuableHolding,
  asOfDate?: string,
  preloaded?: HoldingLedgerSource,
): HoldingValue {
  const effectiveDate = asOfDate ?? todayIso();
  const cashFlows = preloaded
    ? (preloaded.flowsByHolding.get(holding.id) ?? []).filter(
        (f) => asOfDate === undefined || f.date <= asOfDate,
      )
    : listCashFlowsForHolding(holding.id, asOfDate);
  const base = {
    unitsScaled: null,
    missing: null,
    maturedOn: null,
    closed: false,
    currency: holding.currency,
  } as const;

  if (UNIT_PRICED_TYPES.has(holding.type)) {
    const unitsScaled = unitsHeldScaled(holding, cashFlows);
    // Latest valuation on or before the as-of date. The preloaded list is
    // ordered ascending, so the last one that qualifies is the newest.
    const latest = preloaded
      ? (preloaded.valuationsByHolding.get(holding.id) ?? [])
          .filter((v) => asOfDate === undefined || v.date <= asOfDate)
          .at(-1)
      : getLatestValuation(holding.id, asOfDate);
    const priceDate = latest?.date ?? null;
    if (unitsScaled === null) {
      return {
        ...base,
        currentValueMinor: 0,
        basis: "valuation",
        asOfDate: priceDate,
        missing: "units",
        confidence: "unknown",
      };
    }
    if (unitsScaled <= 0 && cashFlows.length > 0) {
      return {
        ...base,
        currentValueMinor: 0,
        basis: "valuation",
        asOfDate: priceDate,
        unitsScaled: 0,
        closed: true,
        confidence: "reported",
      };
    }
    if (!latest) {
      return {
        ...base,
        currentValueMinor: 0,
        basis: "valuation",
        asOfDate: null,
        unitsScaled,
        missing: "price",
        confidence: "unknown",
      };
    }
    return {
      ...base,
      currentValueMinor: valueOfUnits(unitsScaled, latest.priceScaled, latest.priceCurrency),
      currency: latest.priceCurrency,
      basis: "valuation",
      asOfDate: latest.date,
      unitsScaled,
      confidence: latest.confidence,
    };
  }

  // Every remaining basis sums flow *amounts*, so a flow denominated in
  // another currency cannot be folded in — and must not be dropped silently.
  const basisForType = ACCRUAL_TYPES.has(holding.type)
    ? "accrual"
    : holding.type === "govt_scheme"
      ? "balance"
      : "net_invested";
  if (cashFlows.some((cf) => cf.currency !== holding.currency)) {
    return {
      ...base,
      currentValueMinor: 0,
      basis: basisForType,
      asOfDate: effectiveDate,
      missing: "currency",
      confidence: "unknown",
    };
  }

  if (ACCRUAL_TYPES.has(holding.type)) {
    const rateBps = holding.rateBps ?? 0;
    const maturity = holding.maturityDate ?? null;
    const isMatured = maturity !== null && effectiveDate >= maturity;
    const hasMaturityFlow = cashFlows.some((cf) => cf.flowType === "maturity");
    const hasPayoutAfterMaturity =
      isMatured && cashFlows.some((cf) => cf.flowType === "redemption");

    if (hasMaturityFlow || hasPayoutAfterMaturity) {
      return {
        ...base,
        currentValueMinor: 0,
        basis: "accrual",
        asOfDate: effectiveDate,
        closed: true,
        confidence: "reported",
      };
    }
    if (isMatured) {
      return {
        ...base,
        currentValueMinor: computeAccrualValueMinor(cashFlows, rateBps, maturity),
        basis: "accrual",
        asOfDate: maturity,
        maturedOn: maturity,
        confidence: "estimated",
      };
    }
    return {
      ...base,
      currentValueMinor: computeAccrualValueMinor(cashFlows, rateBps, effectiveDate),
      basis: "accrual",
      asOfDate: effectiveDate,
      confidence: "estimated",
    };
  }

  if (holding.type === "govt_scheme") {
    return {
      ...base,
      currentValueMinor: computeSchemeBalanceMinor(cashFlows),
      basis: "balance",
      asOfDate: effectiveDate,
      // Every component is a flow the user reported; nothing is modelled.
      confidence: "reported",
    };
  }

  return {
    ...base,
    currentValueMinor: computeNetInvestedMinor(cashFlows),
    basis: "net_invested",
    asOfDate: effectiveDate,
    // Cash in minus cash out is a floor on the value, not the value.
    confidence: "estimated",
  };
}

export interface HoldingsTotal {
  /** Per-currency subtotals — never one number, since holdings can be priced
   * in different currencies and the rate belongs to the caller's as-of date. */
  byCurrency: Map<Currency, number>;
  /** Weakest confidence among the holdings contributing to each currency,
   * ready to hand to `aggregateToBase`. */
  confidenceByCurrency: Map<Currency, ConfidenceLevel>;
}

/**
 * Value of every holding as of `asOfDate`, per currency — used for net-worth
 * history. Unknown values count as 0 (and carry their `unknown` confidence
 * into the currency they would have landed in, so an incomplete total still
 * says so).
 */
export function getHoldingsTotalByCurrency(
  asOfDate: string,
  preloaded?: HoldingLedgerSource,
  holdings?: readonly ValuableHolding[],
): HoldingsTotal {
  const byCurrency = new Map<Currency, number>();
  const levels = new Map<Currency, ConfidenceLevel[]>();

  for (const holding of holdings ?? listHoldings()) {
    const value = getHoldingValue(holding, asOfDate, preloaded);
    byCurrency.set(value.currency, (byCurrency.get(value.currency) ?? 0) + value.currentValueMinor);
    levels.set(value.currency, [...(levels.get(value.currency) ?? []), value.confidence]);
  }

  return {
    byCurrency,
    confidenceByCurrency: new Map(
      [...levels].map(([currency, list]) => [currency, weakestConfidence(list)]),
    ),
  };
}
