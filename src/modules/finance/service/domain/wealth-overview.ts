import { allCashFlowsByHolding } from "../../db/queries/domain/net-worth";
import { buildWealthTree, type WealthTree } from "./wealth-tree";
import type { NetWorthComponent } from "./net-worth-scopes";
import type { HoldingLedger } from "./ledger";

/**
 * Thin DB wrapper around the pure `buildWealthTree` — loads the cash flows
 * that the tree needs and delegates the arithmetic.
 *
 * The caller provides `components` (from `getNetWorthByScope().scopes.total`)
 * so the same pass over accounts and holdings is not repeated.
 */
export function getWealthTree(
  components: readonly NetWorthComponent[],
  asOf: string,
  baseCurrency: string,
  ledger?: HoldingLedger,
): WealthTree {
  const flowsByHolding = ledger?.flowsByHolding ?? allCashFlowsByHolding();
  return buildWealthTree(components, flowsByHolding, asOf, baseCurrency);
}
