// @vitest-environment node
import { describe, expect, it } from "vitest";
import { buildWealthTree, type CashFlowsByHolding, type ComponentCashFlow } from "./wealth-tree";
import type { NetWorthComponent } from "./net-worth-scopes";
import { UNITS_SCALE } from "../utility/units";

const AS_OF = "2026-10-06";
const INR = "INR";

function comp(
  overrides: Partial<NetWorthComponent> & Pick<NetWorthComponent, "id" | "name" | "ownedMinor">,
): NetWorthComponent {
  return {
    kind: "holding",
    type: "equity",
    fundCategory: null,
    sector: null,
    country: null,
    marketCapBand: null,
    entityId: 1,
    accountId: null,
    isin: null,
    platform: "Unassigned",
    category: "stocks_etfs",
    currency: INR,
    minor: overrides.ownedMinor,
    ownershipBps: 10_000,
    liquidity: "liquid",
    isLiability: false,
    isFinancial: true,
    confidence: "reported",
    ...overrides,
  };
}

function cf(
  holdingId: number,
  date: string,
  amountMinor: number,
  unitsScaled: number | null = null,
  flowType = "contribution",
): ComponentCashFlow {
  return { holdingId, date, amountMinor, unitsScaled, flowType };
}

function expectXirrClose(actual: number | null, expected: number, label: string) {
  expect(actual, `${label}: XIRR should not be null`).not.toBeNull();
  const diff = Math.abs(actual! - expected);
  expect(
    diff,
    `${label}: XIRR ${(actual! * 100).toFixed(2)}% should be within ±0.1pp of ${(expected * 100).toFixed(1)}%`,
  ).toBeLessThan(0.001);
}

// ─────────────────────────────────────────────────────────────────────
// ITC fixture — as of 2026-10-06, price ₹412.60
//   Zerodha  120 shares @ ₹268.90 on 2022-07-11
//   Upstox   200 shares @ ₹428.50 on 2024-04-08
// ─────────────────────────────────────────────────────────────────────

const ITC_ISIN = "INE154A01025";
const ZERODHA_ID = 1;
const UPSTOX_ID = 2;

const itcComponents: NetWorthComponent[] = [
  comp({
    id: ZERODHA_ID,
    name: "ITC",
    isin: ITC_ISIN,
    platform: "Zerodha",
    ownedMinor: 4_951_200, // 120 × ₹412.60
  }),
  comp({
    id: UPSTOX_ID,
    name: "ITC",
    isin: ITC_ISIN,
    platform: "Upstox",
    ownedMinor: 8_252_000, // 200 × ₹412.60
  }),
];

const itcFlows: CashFlowsByHolding = new Map([
  [ZERODHA_ID, [cf(ZERODHA_ID, "2022-07-11", -3_226_800, 120 * UNITS_SCALE)]],
  [UPSTOX_ID, [cf(UPSTOX_ID, "2024-04-08", -8_570_000, 200 * UNITS_SCALE)]],
]);

describe("ITC fixture", () => {
  const tree = buildWealthTree(itcComponents, itcFlows, AS_OF, INR);
  const cat = tree.categories[0];
  const instrument = cat.byInstrument[0];

  it("merges into one category with one instrument", () => {
    expect(tree.categories).toHaveLength(1);
    expect(cat.category).toBe("stocks_etfs");
    expect(cat.byInstrument).toHaveLength(1);
    expect(instrument.isin).toBe(ITC_ISIN);
    expect(instrument.platforms).toHaveLength(2);
  });

  it("combined: 320 shares, value ₹1,32,032, invested ₹1,17,968, P&L +₹14,064 (+11.9%)", () => {
    expect(instrument.unitsScaled).toBe(320 * UNITS_SCALE);
    expect(instrument.valueMinor).toBe(13_203_200);
    expect(instrument.investedMinor).toBe(11_796_800);
    expect(instrument.plMinor).toBe(1_406_400);
    expect(instrument.plPercent).toBeCloseTo(0.1192, 3);
  });

  it("combined avg cost = ₹368.65", () => {
    expect(instrument.avgCostMinor).toBe(36_865);
  });

  it("combined XIRR ≈ 3.8%", () => {
    expectXirrClose(instrument.xirr.rate, 0.038, "Combined ITC");
  });

  it("Zerodha XIRR ≈ 10.6%", () => {
    const zerodha = instrument.platforms.find((p) => p.platform === "Zerodha")!;
    expect(zerodha.valueMinor).toBe(4_951_200);
    expect(zerodha.investedMinor).toBe(3_226_800);
    expectXirrClose(zerodha.xirr.rate, 0.106, "Zerodha ITC");
  });

  it("Upstox P&L = −₹3,180, XIRR ≈ −1.5%", () => {
    const upstox = instrument.platforms.find((p) => p.platform === "Upstox")!;
    expect(upstox.valueMinor).toBe(8_252_000);
    expect(upstox.investedMinor).toBe(8_570_000);
    expect(upstox.plMinor).toBe(-318_000);
    expectXirrClose(upstox.xirr.rate, -0.015, "Upstox ITC");
  });

  it("category and total numbers are consistent", () => {
    expect(cat.valueMinor).toBe(13_203_200);
    expect(cat.investedMinor).toBe(11_796_800);
    expect(cat.plMinor).toBe(1_406_400);
    expect(tree.totalValueMinor).toBe(13_203_200);
    expect(tree.totalInvestedMinor).toBe(11_796_800);
    expect(tree.totalPlMinor).toBe(1_406_400);
  });
});

// ─────────────────────────────────────────────────────────────────────
// ISIN merge: no-ISIN holdings stay separate
// ─────────────────────────────────────────────────────────────────────

describe("ISIN merge", () => {
  it("holdings without ISIN stay separate with merge hint", () => {
    const a = comp({ id: 10, name: "Stock A", ownedMinor: 100_000 });
    const b = comp({ id: 11, name: "Stock B", ownedMinor: 200_000 });
    const flows: CashFlowsByHolding = new Map([
      [10, [cf(10, "2022-01-01", -80_000, 10 * UNITS_SCALE)]],
      [11, [cf(11, "2022-01-01", -150_000, 20 * UNITS_SCALE)]],
    ]);
    const tree = buildWealthTree([a, b], flows, AS_OF, INR);
    const instruments = tree.categories[0].byInstrument;
    expect(instruments).toHaveLength(2);
    for (const inst of instruments) {
      expect(inst.isin).toBeNull();
      expect(inst.isinMergeHint).toBe("Add the ISIN to combine with other platforms");
    }
  });
});

// ─────────────────────────────────────────────────────────────────────
// Unassigned platform
// ─────────────────────────────────────────────────────────────────────

describe("unassigned platform", () => {
  it("holding without institution shows as Unassigned", () => {
    const h = comp({ id: 20, name: "Orphan", ownedMinor: 500_000 });
    const flows: CashFlowsByHolding = new Map([
      [20, [cf(20, "2022-01-01", -300_000, 5 * UNITS_SCALE)]],
    ]);
    const tree = buildWealthTree([h], flows, AS_OF, INR);
    expect(tree.categories[0].byPlatform[0].platform).toBe("Unassigned");
  });
});

// ─────────────────────────────────────────────────────────────────────
// Bank accounts: value only
// ─────────────────────────────────────────────────────────────────────

describe("bank accounts", () => {
  it("show value only — no invested, P&L, or XIRR", () => {
    const savings = comp({
      id: 30,
      kind: "account",
      type: "savings",
      name: "SBI Savings",
      category: "bank_accounts",
      platform: "SBI",
      ownedMinor: 5_000_000,
    });
    const tree = buildWealthTree([savings], new Map(), AS_OF, INR);
    const cat = tree.categories[0];
    expect(cat.category).toBe("bank_accounts");
    expect(cat.valueMinor).toBe(5_000_000);
    expect(cat.investedMinor).toBeNull();
    expect(cat.plMinor).toBeNull();
    expect(cat.xirr.rate).toBeNull();
    expect(cat.xirr.reason).toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────────────
// Mixed categories: P&L must not include bank account value
// ─────────────────────────────────────────────────────────────────────

describe("mixed categories", () => {
  it("P&L sums only investment categories, not bank accounts", () => {
    const savings = comp({
      id: 50,
      kind: "account",
      type: "savings",
      name: "SBI",
      category: "bank_accounts",
      platform: "SBI",
      ownedMinor: 10_000_000,
    });
    const stock = comp({
      id: 51,
      name: "Infosys",
      platform: "Zerodha",
      ownedMinor: 5_000_000,
    });
    const flows: CashFlowsByHolding = new Map([
      [51, [cf(51, "2022-01-01", -4_000_000, 100 * UNITS_SCALE)]],
    ]);
    const tree = buildWealthTree([savings, stock], flows, AS_OF, INR);
    expect(tree.totalValueMinor).toBe(15_000_000);
    expect(tree.totalInvestedMinor).toBe(4_000_000);
    expect(tree.totalPlMinor).toBe(1_000_000);
  });
});

// ─────────────────────────────────────────────────────────────────────
// XIRR "—" with reason
// ─────────────────────────────────────────────────────────────────────

describe("XIRR unavailable", () => {
  it("reason: first flow < 365 days old", () => {
    const h = comp({ id: 40, name: "New Stock", ownedMinor: 1_000_000 });
    const flows: CashFlowsByHolding = new Map([
      [40, [cf(40, "2026-03-01", -800_000, 10 * UNITS_SCALE)]],
    ]);
    const tree = buildWealthTree([h], flows, AS_OF, INR);
    const inst = tree.categories[0].byInstrument[0];
    expect(inst.xirr.rate).toBeNull();
    expect(inst.xirr.reason).toBe("First flow is under 365 days old");
  });

  it("reason: no dated cash flows", () => {
    const h = comp({ id: 41, name: "Legacy Stock", ownedMinor: 500_000 });
    const tree = buildWealthTree([h], new Map(), AS_OF, INR);
    const inst = tree.categories[0].byInstrument[0];
    expect(inst.xirr.rate).toBeNull();
    expect(inst.xirr.reason).toBe("No dated cash flows");
  });
});

// ─────────────────────────────────────────────────────────────────────
// Purity: builds from synthetic data, proving query count is O(1)
// ─────────────────────────────────────────────────────────────────────

describe("purity", () => {
  it("works without DB access for any number of holdings", () => {
    const N = 50;
    const components = Array.from({ length: N }, (_, i) =>
      comp({
        id: i + 100,
        name: `Stock ${i}`,
        platform: ["Zerodha", "Upstox", "Groww"][i % 3],
        ownedMinor: (i + 1) * 100_000,
      }),
    );
    const flows: CashFlowsByHolding = new Map(
      components.map((c) => [
        c.id,
        [cf(c.id, "2022-01-01", -Math.floor(c.ownedMinor / 2), 100 * UNITS_SCALE)],
      ]),
    );
    const tree = buildWealthTree(components, flows, AS_OF, INR);
    expect(tree.categories).toHaveLength(1);
    expect(tree.categories[0].byPlatform).toHaveLength(3);
    expect(tree.categories[0].byInstrument).toHaveLength(N);
  });
});
