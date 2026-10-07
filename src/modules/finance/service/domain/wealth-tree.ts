import type { NetWorthComponent } from "./net-worth-scopes";
import {
  type HomeCategory,
  HOME_CATEGORY_ORDER,
  HOME_CATEGORY_LABELS,
  HOME_CATEGORY_SLUGS,
  isValueOnlyCategory,
} from "./home-categories";
import { computeXirr, type CashFlowInput } from "../utility/returns";
import { UNITS_SCALE } from "../utility/units";
import { divRound, toSafeNumber } from "../utility/integer-math";
import { daysBetween } from "@/lib/dates";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface XirrResult {
  rate: number | null;
  reason: string | null;
}

export interface WealthNodeNumbers {
  valueMinor: number;
  investedMinor: number | null;
  plMinor: number | null;
  plPercent: number | null;
  xirr: XirrResult;
  currency: string;
}

export interface PositionNode extends WealthNodeNumbers {
  holdingId: number;
  name: string;
  isin: string | null;
  platform: string;
  unitsScaled: number | null;
  avgCostMinor: number | null;
  isinMergeHint: string | null;
}

export interface PlatformNode extends WealthNodeNumbers {
  platform: string;
  positions: PositionNode[];
}

export interface InstrumentNode extends WealthNodeNumbers {
  name: string;
  isin: string | null;
  isinMergeHint: string | null;
  unitsScaled: number | null;
  avgCostMinor: number | null;
  platforms: PlatformNode[];
}

export interface CategoryNode extends WealthNodeNumbers {
  category: HomeCategory;
  label: string;
  slug: string;
  byPlatform: PlatformNode[];
  byInstrument: InstrumentNode[];
}

export interface WealthTree {
  asOf: string;
  currency: string;
  totalValueMinor: number;
  totalInvestedMinor: number;
  totalPlMinor: number;
  totalPlPercent: number | null;
  totalXirr: XirrResult;
  categories: CategoryNode[];
  liabilities: CategoryNode | null;
}

// ---------------------------------------------------------------------------
// Cash-flow input
// ---------------------------------------------------------------------------

export interface ComponentCashFlow {
  holdingId: number;
  date: string;
  amountMinor: number;
  unitsScaled: number | null;
  flowType: string;
}

export type CashFlowsByHolding = ReadonlyMap<number, readonly ComponentCashFlow[]>;

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

const NO_XIRR: XirrResult = { rate: null, reason: null };

function computeInvestedMinor(flows: readonly ComponentCashFlow[]): number {
  let invested = 0;
  let redeemed = 0;
  for (const f of flows) {
    if (f.amountMinor < 0) invested += -f.amountMinor;
    else if (f.flowType === "redemption" || f.flowType === "maturity") redeemed += f.amountMinor;
  }
  return Math.max(0, invested - redeemed);
}

function computeUnitsHeld(flows: readonly ComponentCashFlow[]): number | null {
  const unitFlows = flows.filter((f) => f.unitsScaled !== null);
  if (unitFlows.length === 0) return null;
  return unitFlows.reduce((sum, f) => sum + (f.unitsScaled ?? 0), 0);
}

function computeAvgCost(investedMinor: number, unitsScaled: number | null): number | null {
  if (unitsScaled === null || unitsScaled <= 0 || investedMinor <= 0) return null;
  return toSafeNumber(
    divRound(BigInt(investedMinor) * BigInt(UNITS_SCALE), BigInt(unitsScaled)),
    "avgCost",
  );
}

function computeSliceXirr(
  flows: readonly ComponentCashFlow[],
  currentValueMinor: number,
  asOf: string,
): XirrResult {
  const datedFlows = flows.filter((f) => f.amountMinor !== 0);
  if (datedFlows.length === 0) {
    return { rate: null, reason: "No dated cash flows" };
  }
  const earliest = datedFlows.reduce((min, f) => (f.date < min ? f.date : min), datedFlows[0].date);
  if (daysBetween(earliest, asOf) < 365) {
    return { rate: null, reason: "First flow is under 365 days old" };
  }
  const xirrFlows: CashFlowInput[] = datedFlows.map((f) => ({
    amountMinor: f.amountMinor,
    date: f.date,
  }));
  const rate = computeXirr(xirrFlows, currentValueMinor, asOf);
  return { rate, reason: rate === null ? "Could not solve" : null };
}

function plPercent(plMinor: number, investedMinor: number): number | null {
  if (investedMinor === 0) return null;
  return plMinor / investedMinor;
}

function mergeNumbers(nodes: WealthNodeNumbers[]): Omit<WealthNodeNumbers, "xirr" | "currency"> {
  let v = 0;
  let inv = 0;
  let pl = 0;
  let hasInvested = false;
  let hasPl = false;
  for (const n of nodes) {
    v += n.valueMinor;
    if (n.investedMinor !== null) {
      inv += n.investedMinor;
      hasInvested = true;
    }
    if (n.plMinor !== null) {
      pl += n.plMinor;
      hasPl = true;
    }
  }
  return {
    valueMinor: v,
    investedMinor: hasInvested ? inv : null,
    plMinor: hasPl ? pl : null,
    plPercent: hasPl && hasInvested && inv !== 0 ? pl / inv : null,
  };
}

function mergeFlows(holdingIds: number[], flowsByHolding: CashFlowsByHolding): ComponentCashFlow[] {
  const all: ComponentCashFlow[] = [];
  for (const id of holdingIds) {
    const flows = flowsByHolding.get(id);
    if (flows) all.push(...flows);
  }
  return all;
}

// ---------------------------------------------------------------------------
// Position building
// ---------------------------------------------------------------------------

function buildPosition(
  c: NetWorthComponent,
  flows: readonly ComponentCashFlow[],
  asOf: string,
  valueOnly: boolean,
): PositionNode {
  if (valueOnly) {
    return {
      holdingId: c.id,
      name: c.name,
      isin: c.isin,
      platform: c.platform,
      unitsScaled: null,
      avgCostMinor: null,
      valueMinor: c.ownedMinor,
      investedMinor: null,
      plMinor: null,
      plPercent: null,
      xirr: NO_XIRR,
      isinMergeHint: null,
      currency: c.currency,
    };
  }

  const investedMinor = computeInvestedMinor(flows);
  const pl = c.ownedMinor - investedMinor;
  const xirr = computeSliceXirr(flows, c.ownedMinor, asOf);
  const unitsScaled = computeUnitsHeld(flows);
  const avgCostMinor = computeAvgCost(investedMinor, unitsScaled);

  return {
    holdingId: c.id,
    name: c.name,
    isin: c.isin,
    platform: c.platform,
    unitsScaled,
    avgCostMinor,
    valueMinor: c.ownedMinor,
    investedMinor,
    plMinor: pl,
    plPercent: plPercent(pl, investedMinor),
    xirr,
    isinMergeHint:
      c.kind === "holding" && c.isin === null
        ? "Add the ISIN to combine with other platforms"
        : null,
    currency: c.currency,
  };
}

// ---------------------------------------------------------------------------
// Tree building
// ---------------------------------------------------------------------------

export function buildWealthTree(
  components: readonly NetWorthComponent[],
  flowsByHolding: CashFlowsByHolding,
  asOf: string,
  baseCurrency: string,
): WealthTree {
  const byCategory = new Map<HomeCategory, NetWorthComponent[]>();
  for (const c of components) {
    const list = byCategory.get(c.category);
    if (list) list.push(c);
    else byCategory.set(c.category, [c]);
  }

  // HOME_CATEGORY_ORDER excludes loans_cards — they go into liabilities.
  const categories: CategoryNode[] = [];
  const assetHoldingIds: number[] = [];

  for (const cat of HOME_CATEGORY_ORDER) {
    const items = byCategory.get(cat);
    if (!items || items.length === 0) continue;
    categories.push(buildCategoryNode(cat, items, flowsByHolding, asOf, baseCurrency));
    for (const c of items) {
      if (c.kind === "holding") assetHoldingIds.push(c.id);
    }
  }

  const liabilityItems = byCategory.get("loans_cards");
  const liabilities =
    liabilityItems && liabilityItems.length > 0
      ? buildCategoryNode("loans_cards", liabilityItems, flowsByHolding, asOf, baseCurrency)
      : null;

  const assetMerged = mergeNumbers(categories);

  // Net worth = assets + liabilities (liabilities are already negative).
  const totalValueMinor = assetMerged.valueMinor + (liabilities?.valueMinor ?? 0);
  const totalInvestedMinor = assetMerged.investedMinor ?? 0;
  const totalPlMinor = assetMerged.plMinor ?? 0;

  // XIRR uses only holdings' value as the terminal, not bank accounts.
  const holdingValueMinor = components
    .filter((c) => c.kind === "holding" && c.category !== "loans_cards")
    .reduce((sum, c) => sum + c.ownedMinor, 0);
  const allFlows = mergeFlows(assetHoldingIds, flowsByHolding);
  const totalXirr = computeSliceXirr(allFlows, holdingValueMinor, asOf);

  return {
    asOf,
    currency: baseCurrency,
    totalValueMinor,
    totalInvestedMinor,
    totalPlMinor,
    totalPlPercent: totalInvestedMinor !== 0 ? totalPlMinor / totalInvestedMinor : null,
    totalXirr,
    categories,
    liabilities,
  };
}

function buildCategoryNode(
  category: HomeCategory,
  components: NetWorthComponent[],
  flowsByHolding: CashFlowsByHolding,
  asOf: string,
  baseCurrency: string,
): CategoryNode {
  const valueOnly = isValueOnlyCategory(category);

  const positions: PositionNode[] = components.map((c) => {
    const flows = c.kind === "holding" ? (flowsByHolding.get(c.id) ?? []) : [];
    return buildPosition(c, flows, asOf, valueOnly);
  });

  // ── By platform ──
  const platformMap = new Map<string, PositionNode[]>();
  for (const p of positions) {
    const list = platformMap.get(p.platform);
    if (list) list.push(p);
    else platformMap.set(p.platform, [p]);
  }

  const byPlatform: PlatformNode[] = [...platformMap.entries()].map(
    ([platform, platformPositions]) => {
      const merged = mergeNumbers(platformPositions);
      const holdingIds = components
        .filter((c) => c.platform === platform && c.kind === "holding")
        .map((c) => c.id);
      const flows = mergeFlows(holdingIds, flowsByHolding);
      const xirr = valueOnly ? NO_XIRR : computeSliceXirr(flows, merged.valueMinor, asOf);
      return {
        platform,
        ...merged,
        xirr,
        positions: platformPositions,
        currency: baseCurrency,
      };
    },
  );

  // ── By instrument (merge by ISIN) ──
  const instrumentMap = new Map<string, PositionNode[]>();
  for (const p of positions) {
    const key = p.isin ?? `__no_isin_${p.holdingId}`;
    const list = instrumentMap.get(key);
    if (list) list.push(p);
    else instrumentMap.set(key, [p]);
  }

  const byInstrument: InstrumentNode[] = [...instrumentMap.entries()].map(
    ([key, instrumentPositions]) => {
      const merged = mergeNumbers(instrumentPositions);
      const isin = key.startsWith("__no_isin_") ? null : key;
      const holdingIds = instrumentPositions.map((p) => p.holdingId);
      const flows = mergeFlows(holdingIds, flowsByHolding);
      const xirr = valueOnly ? NO_XIRR : computeSliceXirr(flows, merged.valueMinor, asOf);

      const totalUnits = instrumentPositions.reduce((sum, p) => sum + (p.unitsScaled ?? 0), 0);
      const unitsScaled = totalUnits > 0 ? totalUnits : null;
      const avgCostMinor = computeAvgCost(merged.investedMinor ?? 0, unitsScaled);

      // Per-platform sub-nodes for this instrument.
      const platMap = new Map<string, PositionNode[]>();
      for (const p of instrumentPositions) {
        const list = platMap.get(p.platform);
        if (list) list.push(p);
        else platMap.set(p.platform, [p]);
      }
      const platforms: PlatformNode[] = [...platMap.entries()].map(([platform, platPositions]) => {
        const platMerged = mergeNumbers(platPositions);
        const platHoldingIds = platPositions.map((pp) => pp.holdingId);
        const platFlows = mergeFlows(platHoldingIds, flowsByHolding);
        const platXirr = valueOnly
          ? NO_XIRR
          : computeSliceXirr(platFlows, platMerged.valueMinor, asOf);
        return {
          platform,
          ...platMerged,
          xirr: platXirr,
          positions: platPositions,
          currency: baseCurrency,
        };
      });

      return {
        name: instrumentPositions[0].name,
        isin,
        isinMergeHint: isin === null ? instrumentPositions[0].isinMergeHint : null,
        ...merged,
        xirr,
        unitsScaled,
        avgCostMinor,
        platforms,
        currency: baseCurrency,
      };
    },
  );

  // ── Category-level numbers ──
  const catMerged = mergeNumbers(positions);
  const catHoldingIds = components.filter((c) => c.kind === "holding").map((c) => c.id);
  const catFlows = mergeFlows(catHoldingIds, flowsByHolding);
  const catXirr = valueOnly ? NO_XIRR : computeSliceXirr(catFlows, catMerged.valueMinor, asOf);

  return {
    category,
    label: HOME_CATEGORY_LABELS[category],
    slug: HOME_CATEGORY_SLUGS[category],
    ...catMerged,
    xirr: catXirr,
    byPlatform,
    byInstrument,
    currency: baseCurrency,
  };
}
