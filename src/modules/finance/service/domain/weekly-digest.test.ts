import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { setupTestDb, teardownTestDb } from "@/test/db";
import { createAccount } from "./accounts";
import { createCategory } from "./categories";
import { createGoal } from "./goals";
import { createHolding, recordCashFlow } from "./investments";
import { createTransaction, voidTransaction } from "./transactions";
import { getExpenseTotalsByWindow, getGoalContributions } from "./weekly-digest";

beforeEach(setupTestDb);
afterEach(teardownTestDb);

const THIS_WEEK = { from: "2026-03-09", to: "2026-03-15" };
const LAST_WEEK = { from: "2026-03-02", to: "2026-03-08" };

describe("getExpenseTotalsByWindow", () => {
  function setup() {
    const account = createAccount({ name: "Checking", type: "checking", openingBalanceMinor: 0 });
    const other = createAccount({ name: "Savings", type: "savings", openingBalanceMinor: 0 });
    const category = createCategory({ name: "Food", type: "expense" });
    const spend = (date: string, amountMinor: number) =>
      createTransaction({
        type: "expense",
        accountId: account.id,
        categoryId: category.id,
        amountMinor,
        date,
      });
    return { account, other, spend };
  }

  it("includes both ends of a window and skips voided rows and transfers", () => {
    const { account, other, spend } = setup();
    spend("2026-03-09", 100);
    spend("2026-03-15", 200);
    spend("2026-03-16", 400);
    spend("2026-03-08", 800);
    voidTransaction(spend("2026-03-10", 1600).id, "mistake");
    createTransaction({
      type: "transfer",
      accountId: account.id,
      toAccountId: other.id,
      amountMinor: 3200,
      date: "2026-03-11",
    });

    const result = getExpenseTotalsByWindow([THIS_WEEK, LAST_WEEK]);
    expect(result.totalsMinor).toEqual([300, 800]);
    expect(result.hasEarlierSpend).toBe(false);
    expect(getExpenseTotalsByWindow([THIS_WEEK]).hasEarlierSpend).toBe(true);
  });

  it("returns null for a window with a currency that has no rate", () => {
    const dollars = createAccount({
      name: "USD",
      type: "checking",
      currency: "USD",
      openingBalanceMinor: 0,
    });
    createTransaction({
      type: "expense",
      accountId: dollars.id,
      categoryId: createCategory({ name: "Travel", type: "expense" }).id,
      amountMinor: 500,
      currency: "USD",
      date: "2026-03-10",
    });

    expect(getExpenseTotalsByWindow([THIS_WEEK, LAST_WEEK]).totalsMinor).toEqual([null, 0]);
  });
});

describe("getGoalContributions", () => {
  it("adds contributions to goal-linked holdings inside the window", () => {
    const goal = createGoal({ name: "House", targetAmountMinor: 1_000_000 });
    const linked = createHolding({ type: "govt_scheme", name: "PPF", linkedGoalId: goal.id });
    const unlinked = createHolding({ type: "govt_scheme", name: "Other" });
    const add = (holdingId: number, date: string, amountMinor: number) =>
      recordCashFlow({ holdingId, date, flowType: "contribution", amountMinor });
    add(linked.id, "2026-03-09", 100);
    add(linked.id, "2026-03-15", 200);
    add(linked.id, "2026-03-08", 400);
    add(unlinked.id, "2026-03-10", 800);
    recordCashFlow({
      holdingId: linked.id,
      date: "2026-03-11",
      flowType: "interest",
      amountMinor: 1600,
    });

    expect(getGoalContributions(THIS_WEEK)).toMatchObject({ totalMinor: 300, goalCount: 1 });
  });
});
