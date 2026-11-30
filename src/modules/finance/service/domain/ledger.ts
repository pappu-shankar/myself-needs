import {
  allCashFlowsByHolding,
  allValuationsByHolding,
  type PreloadedFlow,
  type PreloadedValuationRow,
} from "../../db/queries/domain/net-worth";
import {
  listAllCashFlowsNewestFirst,
  listAllValuationsNewestFirst,
} from "../../db/queries/domain/investments";

/**
 * Every holding's history read in two queries, so valuing many holdings costs
 * the same as valuing one. Loaded per call and handed down — never cached, so a
 * figure is always computed from the ledger as it stands (decision 16).
 */
export interface HoldingLedger {
  /** Live flows, oldest first. */
  flowsByHolding: Map<number, PreloadedFlow[]>;
  /** Oldest first. */
  valuationsByHolding: Map<number, PreloadedValuationRow[]>;
}

export function loadHoldingLedger(): HoldingLedger {
  return {
    flowsByHolding: allCashFlowsByHolding(),
    valuationsByHolding: allValuationsByHolding(),
  };
}

/** One holding's flows newest first — the order `listCashFlowsForHolding` returns,
 * which XIRR and lot matching are fed in. */
export function flowsNewestFirst(ledger: HoldingLedger, holdingId: number): PreloadedFlow[] {
  return [...(ledger.flowsByHolding.get(holdingId) ?? [])].reverse();
}

function pickByHolding<T extends { holdingId: number }>(
  holdingIds: readonly number[],
  rows: readonly T[],
): Record<number, T[]> {
  const picked: Record<number, T[]> = Object.fromEntries(holdingIds.map((id) => [id, []]));
  for (const row of rows) picked[row.holdingId]?.push(row);
  return picked;
}

/** The full history shown on the holdings page, voided flows included, for all
 * the given holdings at once. */
export function getHoldingHistories(holdingIds: readonly number[]) {
  return {
    cashFlowsByHolding: pickByHolding(
      holdingIds,
      listAllCashFlowsNewestFirst({ includeVoided: true }),
    ),
    valuationsByHolding: pickByHolding(holdingIds, listAllValuationsNewestFirst()),
  };
}
