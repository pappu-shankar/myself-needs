import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { countQueries, setupTestDb, teardownTestDb } from "@/test/db";
import { addMonths, startOfMonth, todayIso } from "@/lib/dates";
import { createAccount } from "./accounts";
import { createBudget, getBudgetsForMonth } from "./budgets";
import { getCashFlowStatement } from "./cash-flow";
import { createCategory } from "./categories";
import { createGoal, getFundingPlan, getGoalProgress } from "./goals";
import { getInsights } from "./insights/engine";
import { createCashFlow, createHolding, createValuation } from "./investments";
import { getHoldingsByGoalId, getHoldingsWithValue } from "./investments";
import { getCashFlowsForHolding, getValuationsForHolding } from "./investments";
import { getPortfolioXirrByCurrency, voidCashFlow } from "./investments";
import { getHoldingHistories } from "./ledger";
import { getNetWorthByScope } from "./net-worth-scopes";
import { getFinanceOverview } from "./overview";
import { createRecurringRule, getDueWorklist } from "./recurring";
import { getCapitalGainsEstimate } from "./tax";
import { createTransaction } from "./transactions";
import { getWealthAttribution } from "./wealth-history";
import { getWealthTree } from "./wealth-overview";
import { topInsights } from "../utility/overview";
import { toPriceScaled, toUnitsScaled } from "../utility/units";

beforeEach(setupTestDb);
afterEach(teardownTestDb);

const lastMonth = () => addMonths(startOfMonth(todayIso()), -1);

/** One more of everything the overview iterates over. */
function addRows(n: number) {
  const account = createAccount({ name: `Bank ${n}`, type: "savings", openingBalanceMinor: 1_000 });
  const category = createCategory({ name: `Food ${n}`, type: "expense" });
  createBudget({
    categoryId: category.id,
    monthlyLimitMinor: 50_000,
    currency: "INR",
    effectiveFrom: lastMonth(),
  });
  createTransaction({
    type: "expense",
    accountId: account.id,
    categoryId: category.id,
    amountMinor: 100,
    date: lastMonth(),
  });
  const goal = createGoal({ name: `Goal ${n}`, targetAmountMinor: 1_000_000, currency: "INR" });
  createRecurringRule({
    type: "expense",
    accountId: account.id,
    categoryId: category.id,
    amountMinor: 100,
    currency: "INR",
    frequency: "monthly",
    startDate: lastMonth(),
    linkedGoalId: goal.id,
  });
  const holding = createHolding({
    type: "equity",
    name: `Share ${n}`,
    currency: "INR",
    unitsScaled: null,
    linkedGoalId: goal.id,
  });
  const flow = (date: string, amountMinor: number, units: number) =>
    createCashFlow({
      holdingId: holding.id,
      date,
      amountMinor,
      currency: "INR",
      flowType: amountMinor < 0 ? "contribution" : "redemption",
      unitsScaled: toUnitsScaled(units),
    });
  flow("2024-01-10", -10_000, 10);
  flow(todayIso(), 3_000, -2);
  voidCashFlow(flow("2025-01-10", -999, 1).id, "mistake");
  createValuation({
    holdingId: holding.id,
    date: lastMonth(),
    priceScaled: toPriceScaled(15),
    priceCurrency: "INR",
  });
  return { goal, holding };
}

describe("query counts do not grow with the number of rows", () => {
  const work: [string, () => unknown][] = [
    ["getHoldingsWithValue", () => getHoldingsWithValue()],
    ["getPortfolioXirrByCurrency", () => getPortfolioXirrByCurrency()],
    ["getHoldingHistories", () => getHoldingHistories([1, 2, 3])],
    ["getDueWorklist", () => getDueWorklist()],
    ["getBudgetsForMonth", () => getBudgetsForMonth()],
    ["getCapitalGainsEstimate", () => getCapitalGainsEstimate()],
    ["getFundingPlan", () => getFundingPlan(10_000, "INR")],
    ["getHoldingsByGoalId", () => getHoldingsByGoalId(1)],
    ["getFinanceOverview", () => getFinanceOverview()],
  ];

  it.each(work)("%s", (_name, run) => {
    addRows(1);
    run(); // first use may seed settings rows
    const few = countQueries(run);
    for (let n = 2; n <= 8; n++) addRows(n);
    expect(countQueries(run)).toBe(few);
  });
});

describe("shared inputs do not change any figure", () => {
  it("matches each calculation run on its own", () => {
    const rows = [addRows(1), addRows(2)];
    const month = lastMonth();
    const thisMonth = startOfMonth(todayIso());
    const overview = getFinanceOverview();
    const netWorth = getNetWorthByScope();
    const total = netWorth.scopes.total;

    expect(overview.tree).toEqual(
      getWealthTree(total.components, netWorth.asOf, netWorth.baseCurrency),
    );
    expect(overview.liquidityMinor).toEqual(total.liquidityMinor);
    expect(overview.cashFlow).toEqual(getCashFlowStatement(month, thisMonth));
    expect(overview.attribution).toEqual(getWealthAttribution(month, thisMonth));
    expect(overview.attention).toEqual(topInsights(getInsights()));
    expect(overview.goals.map((g) => g.progress)).toEqual(
      rows.map(({ goal }) => getGoalProgress(goal.id)),
    );
  });

  it("returns each holding's history as the per-holding reads do", () => {
    const ids = [addRows(1), addRows(2)].map(({ holding }) => holding.id);
    const histories = getHoldingHistories(ids);
    for (const id of ids) {
      expect(histories.cashFlowsByHolding[id]).toEqual(
        getCashFlowsForHolding(id, { includeVoided: true }),
      );
      expect(histories.valuationsByHolding[id]).toEqual(getValuationsForHolding(id));
    }
  });
});
