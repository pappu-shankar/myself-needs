/** Holdings with their values and returns, portfolio XIRR and NAV refresh. */

import {
  getHoldingById,
  upsertValuation,
  listHoldings,
  listHoldingsByGoalId,
} from "../../db/queries/domain/investments";
import type { LifecycleScope } from "../../db/queries/lifecycle";
import type { Currency } from "../../db/schema/currency";
import type { InvestmentType } from "../../types";
import { flowsNewestFirst, loadHoldingLedger, type HoldingLedger } from "./ledger";
import { mutualFundNavProvider } from "../utility/price-providers/mutual-fund-nav";
import { computeXirr, type CashFlowInput } from "../utility/returns";
import { todayIso } from "@/lib/dates";
import { DomainError } from "@/modules/core/errors";
import type { LedgerFlow } from "./holding-valuation-math";
import { getHoldingValue, type ValuableHolding } from "./holding-value";

/**
 * The cash flows that are real money movements for XIRR. A govt scheme's
 * credited `interest` stays inside the scheme (it's already in the balance
 * used as the terminal value), so counting it as received would double it.
 */
function xirrFlows(type: InvestmentType, flows: LedgerFlow[]): CashFlowInput[] {
  return flows
    .filter((cf) => !(type === "govt_scheme" && cf.flowType === "interest"))
    .map((cf) => ({ amountMinor: cf.amountMinor, date: cf.date }));
}

function withValueAndXirr<T extends ValuableHolding>(holdings: T[], ledger: HoldingLedger) {
  const today = todayIso();
  return holdings.map((holding) => {
    const value = getHoldingValue(holding, undefined, ledger);
    const cashFlows = flowsNewestFirst(ledger, holding.id);
    // No value → no return: "—", not −100%.
    const xirr =
      value.missing !== null
        ? null
        : computeXirr(xirrFlows(holding.type, cashFlows), value.currentValueMinor, today);
    return { ...holding, ...value, xirr };
  });
}

export function getHoldingsWithValue(
  ledger: HoldingLedger = loadHoldingLedger(),
  scope: LifecycleScope = {},
) {
  return withValueAndXirr(listHoldings(scope), ledger);
}

/** For a goal's detail composition at the app layer — see docs/prd/finance/goal-linked-investments.md. */
export function getHoldingsByGoalId(goalId: number) {
  return withValueAndXirr(listHoldingsByGoalId(goalId), loadHoldingLedger());
}

/**
 * XIRR of every cash flow across every holding plus total current value as
 * a final "as of today" inflow — "computed uniformly... at any level" per
 * docs/prd/finance/returns-analytics.md. Holdings whose value is unknown are
 * left out entirely (their contributions with no value would read as a loss).
 *
 * One rate **per currency**, not one overall: a rate is the solution to a sum
 * of discounted amounts, so pooling rupee and dollar flows into one solve is
 * the cross-currency add in disguise — and converting a decade of flows at
 * their own dates would make the headline return depend on FX history the user
 * never asked about. The UI shows the base currency's rate, with the others
 * listed beside it.
 */
export function getPortfolioXirrByCurrency(): Map<Currency, number | null> {
  const today = todayIso();
  const totals = new Map<Currency, number>();
  const flows = new Map<Currency, CashFlowInput[]>();

  const ledger = loadHoldingLedger();
  for (const holding of listHoldings()) {
    const value = getHoldingValue(holding, undefined, ledger);
    if (value.missing !== null) continue;
    totals.set(value.currency, (totals.get(value.currency) ?? 0) + value.currentValueMinor);
    flows.set(value.currency, [
      ...(flows.get(value.currency) ?? []),
      ...xirrFlows(holding.type, flowsNewestFirst(ledger, holding.id)),
    ]);
  }

  return new Map(
    [...totals].map(([currency, totalMinor]) => [
      currency,
      computeXirr(flows.get(currency) ?? [], totalMinor, today),
    ]),
  );
}

/** Fetches the latest NAV for a domestic mutual fund holding and records it as that day's valuation. Manual click only — see price-providers/mutual-fund-nav.ts. */
export async function refreshMutualFundNav(holdingId: number) {
  const holding = getHoldingById(holdingId);
  if (!holding) throw new DomainError("Holding not found");
  if (holding.type !== "mutual_fund_domestic")
    throw new DomainError("NAV refresh is only available for domestic mutual funds");
  if (!holding.externalCode) throw new DomainError("This holding has no AMFI scheme code set");

  const quote = await mutualFundNavProvider.fetchLatestPrice(holding.externalCode);
  // AMFI NAVs are published in rupees. Storing one against a holding the user
  // has marked as denominated in something else would quietly value it at the
  // wrong scale, so it is refused rather than converted — no rate is invented.
  if (quote.currency !== holding.currency) {
    throw new DomainError(
      `This holding is in ${holding.currency}, but its NAV is published in ${quote.currency}`,
    );
  }

  return upsertValuation({
    holdingId,
    date: quote.date,
    priceScaled: quote.priceScaled,
    priceCurrency: quote.currency,
    source: "market",
    method: "api_quote",
    // The feed republishes AMFI's own figure, so it is better than a typed
    // price — but nothing here has reconciled it against a statement.
    confidence: "reported",
    asOf: quote.date,
  });
}

/**
 * The currency a holding is denominated in — for the action layer, so a typed
 * amount converts with the holding's exponent rather than an assumed two
 * decimals. Same reasoning as `getAccountCurrency`.
 */
export function getHoldingCurrency(holdingId: number): Currency {
  const holding = getHoldingById(holdingId);
  if (!holding) throw new DomainError("Holding not found");
  return holding.currency;
}
