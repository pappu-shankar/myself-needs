import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { setupTestDb, teardownTestDb } from "@/test/db";
import { createAccount } from "../accounts";
import { createCategory } from "../categories";
import { createTransaction, voidTransaction } from "../transactions";
import {
  detectUnusualSpending,
  getUnusualSpending,
  type CategoryExpense,
  type MonthlyCategoryTotal,
} from "./unusual-spending";

const TODAY = "2026-12-15";
const BASELINE = ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"];

function months(
  totals: Record<string, number>,
  { categoryId = 1, categoryName = "Dining", currency = "INR" } = {},
): MonthlyCategoryTotal[] {
  return Object.entries(totals).map(([month, totalMinor]) => ({
    categoryId,
    categoryName,
    currency,
    month,
    totalMinor,
  }));
}

function steady(values: number[], current?: number, options?: Parameters<typeof months>[1]) {
  const totals: Record<string, number> = {};
  values.forEach((v, i) => (totals[BASELINE[BASELINE.length - values.length + i]] = v));
  if (current !== undefined) totals["2026-12"] = current;
  return months(totals, options);
}

const detect = (monthly: MonthlyCategoryTotal[], expenses: CategoryExpense[] = []) =>
  detectUnusualSpending({ today: TODAY, monthly, expenses });

describe("detectUnusualSpending: monthly totals", () => {
  const usual = [580_000, 600_000, 620_000, 600_000, 590_000, 610_000];

  it("flags a month far above the category's usual, with a plain why", () => {
    const [flag, ...rest] = detect(steady(usual, 1_240_000));
    expect(rest).toEqual([]);
    expect(flag).toMatchObject({ kind: "month", amountMinor: 1_240_000, usualMinor: 600_000 });
    expect(flag.why).toBe("₹12,400 on Dining this month vs a usual ₹6,000");
  });

  it("leaves ordinary variation alone", () => {
    expect(detect(steady(usual, 700_000))).toEqual([]);
  });

  it("needs a minimum absolute difference, not only a ratio", () => {
    // ₹200 a month going to ₹600 is triple, but ₹400 is not worth a flag.
    expect(detect(steady([20_000, 20_000, 21_000, 19_000], 60_000))).toEqual([]);
  });

  it("says nothing with under three months of history", () => {
    expect(detect(steady([600_000, 600_000], 5_000_000))).toEqual([]);
    expect(detect(steady([600_000, 0, 0, 600_000, 0], 5_000_000))).toEqual([]);
  });

  it("copes with a perfectly steady category (zero MAD)", () => {
    const flat = [500_000, 500_000, 500_000, 500_000, 500_000, 500_000];
    expect(detect(steady(flat, 520_000))).toEqual([]);
    expect(detect(steady(flat, 800_000))).toHaveLength(1);
  });

  it("compares within one currency only", () => {
    const inr = steady(usual);
    // The same amount in dollars, with no dollar history, has nothing to compare against.
    const usd = months({ "2026-12": 1_240_000 }, { currency: "USD" });
    expect(detect([...inr, ...usd])).toEqual([]);

    const usdHistory = steady([40_000, 42_000, 41_000, 39_000], 150_000, { currency: "USD" });
    const [flag] = detect([...inr, ...usdHistory]);
    expect(flag).toMatchObject({ currency: "USD", usualMinor: 40_500 });
    expect(flag.why).toBe("$1,500 on Dining this month vs a usual $405");
  });

  it("orders flags by how unusual they are", () => {
    const flags = detect([
      ...steady(usual, 1_000_000),
      ...steady(usual, 3_000_000, { categoryId: 2, categoryName: "Travel" }),
    ]);
    expect(flags.map((f) => f.categoryName)).toEqual(["Travel", "Dining"]);
  });
});

describe("detectUnusualSpending: single transactions", () => {
  const past: CategoryExpense[] = BASELINE.flatMap((month, i) => [
    { id: i * 2 + 1, categoryId: 1, currency: "INR", date: `${month}-05`, amountMinor: 45_000 },
    { id: i * 2 + 2, categoryId: 1, currency: "INR", date: `${month}-20`, amountMinor: 50_000 },
  ]);
  const usualMonths = steady(BASELINE.map(() => 95_000));

  it("flags one purchase far above the usual, once per category", () => {
    const big: CategoryExpense = {
      id: 99,
      categoryId: 1,
      currency: "INR",
      date: "2026-12-12",
      amountMinor: 800_000,
    };
    const monthly = [...usualMonths, ...months({ "2026-12": 800_000 })];
    const flags = detect(monthly, [...past, big]);
    expect(flags).toHaveLength(1);
    expect(flags[0]).toMatchObject({ kind: "transaction", transactionId: 99, usualMinor: 47_500 });
    expect(flags[0].why).toBe("₹8,000 on Dining on 12 Dec vs a usual ₹475 per purchase");
  });

  it("needs enough past purchases to know the usual", () => {
    const few = past.slice(-4);
    const big = { ...few[0], id: 99, date: "2026-12-12", amountMinor: 800_000 };
    const monthly = months({ "2026-12": 800_000 });
    expect(detect(monthly, [...few, big])).toEqual([]);
  });

  it("does not flag an ordinary purchase", () => {
    const normal = { ...past[0], id: 99, date: "2026-12-12", amountMinor: 60_000 };
    expect(detect([...usualMonths, ...months({ "2026-12": 60_000 })], [...past, normal])).toEqual(
      [],
    );
  });
});

describe("getUnusualSpending", () => {
  beforeEach(setupTestDb);
  afterEach(teardownTestDb);

  it("reads live expenses only", () => {
    const account = createAccount({ name: "Savings", type: "checking", currency: "INR" });
    const dining = createCategory({ name: "Dining", type: "expense" });
    const salary = createCategory({ name: "Salary", type: "income" });
    const add = (date: string, amountMinor: number, type: "expense" | "income" = "expense") =>
      createTransaction({
        type,
        accountId: account.id,
        categoryId: type === "expense" ? dining.id : salary.id,
        amountMinor,
        date,
      });
    for (const month of BASELINE) add(`${month}-10`, 600_000);
    add("2026-12-02", 9_000_000, "income");
    const spree = add("2026-12-05", 1_500_000);

    expect(getUnusualSpending(TODAY)).toHaveLength(1);
    voidTransaction(spree.id, "Entered twice");
    expect(getUnusualSpending(TODAY)).toEqual([]);
  });
});
