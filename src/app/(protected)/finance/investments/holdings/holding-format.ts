import { fromUnitsScaled, PRICE_SCALE, UNIT_PRICED_TYPES } from "@/modules/finance/contracts";
import type { CashFlowType, InvestmentType } from "@/modules/finance/contracts";
import type {
  getCashFlowsForHolding,
  getHoldingsWithValue,
  getValuationsForHolding,
} from "@/modules/finance";

export type Holding = ReturnType<typeof getHoldingsWithValue>[number];
export type CashFlow = ReturnType<typeof getCashFlowsForHolding>[number];
export type Valuation = ReturnType<typeof getValuationsForHolding>[number];

/** Units are stored scaled by UNITS_SCALE (1e6); four decimals is what a
 * mutual-fund statement shows. */
export function formatUnits(unitsScaled: number) {
  return fromUnitsScaled(unitsScaled).toLocaleString("en-IN", { maximumFractionDigits: 4 });
}

/** A price is scaled by PRICE_SCALE (1e6) independently of its currency's
 * exponent — a NAV is quoted to four decimals even in a 2-decimal currency —
 * so it is not a money amount and does not go through `formatMoney`. */
export function formatPrice(priceScaled: number, currency: string) {
  const major = priceScaled / PRICE_SCALE;
  return `${major.toLocaleString(currency === "INR" ? "en-IN" : "en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  })} ${currency}`;
}

/** Flows that buy or sell units — units are required for these on unit-priced holdings. */
export const UNIT_FLOWS = new Set<CashFlowType>(["contribution", "redemption", "maturity"]);

export function flowTypeLabel(holdingType: InvestmentType, flowType: CashFlowType) {
  // Govt schemes: `interest` = credited into the scheme (raises the balance),
  // `dividend` = interest paid out to you. See computeSchemeBalance.
  if (holdingType === "govt_scheme") {
    if (flowType === "interest") return "Interest credited";
    if (flowType === "dividend") return "Interest paid out";
  }
  if (flowType === "redemption")
    return UNIT_PRICED_TYPES.has(holdingType) ? "Sell / redeem" : "Withdrawal";
  if (flowType === "contribution")
    return UNIT_PRICED_TYPES.has(holdingType) ? "Buy / invest" : "Deposit / contribution";
  return flowType[0].toUpperCase() + flowType.slice(1);
}
