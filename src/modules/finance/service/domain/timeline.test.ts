import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addDays, todayIso } from "@/lib/dates";
import { countQueries, setupTestDb, teardownTestDb } from "@/test/db";
import { createAccount } from "./accounts";
import { createCategory } from "./categories";
import { archiveGoalById, createGoal } from "./goals";
import { archiveInsurancePolicyById, createInsurancePolicy } from "./insurance";
import { archiveRecurringRuleById, createRecurringRule, pauseRecurringRuleById } from "./recurring";
import { getTimelineItems } from "./timeline";

beforeEach(setupTestDb);
afterEach(teardownTestDb);

const today = todayIso();

function rule(startDate: string) {
  const account = createAccount({ name: "Checking", type: "checking", openingBalanceMinor: 0 });
  const category = createCategory({ name: "Rent", type: "expense" });
  return createRecurringRule({
    type: "expense",
    accountId: account.id,
    categoryId: category.id,
    amountMinor: 1000,
    frequency: "monthly",
    startDate,
    note: "Rent",
  });
}

function policy(renewalDate: string | null, name = "Health cover") {
  return createInsurancePolicy({
    type: "health",
    provider: "Acme",
    name,
    premiumAmountMinor: 1000,
    premiumFrequency: "yearly",
    startDate: "2020-01-01",
    renewalDate,
    currency: "INR",
  });
}

describe("finance getTimelineItems", () => {
  it("is empty for an empty or inverted range", () => {
    policy("2026-03-10");
    expect(getTimelineItems("2026-04-01", "2026-04-30")).toEqual([]);
    expect(getTimelineItems("2026-03-31", "2026-03-01")).toEqual([]);
  });

  it("includes renewals on both range edges", () => {
    policy("2026-03-01", "Start");
    policy("2026-03-31", "End");
    policy("2026-04-01", "After");
    policy(null, "Undated");
    expect(getTimelineItems("2026-03-01", "2026-03-31").map((i) => i.title)).toEqual([
      "Start renewal",
      "End renewal",
    ]);
  });

  it("lists recurring periods in range, due once passed and upcoming ahead", () => {
    rule(addDays(today, -35));
    const items = getTimelineItems(addDays(today, -40), addDays(today, 40)).filter(
      (i) => i.kind === "recurring-due",
    );
    expect(items.length).toBeGreaterThanOrEqual(3);
    for (const item of items) {
      expect(item.status).toBe(item.date <= today ? "due" : "upcoming");
      expect(item.href).toBe("/finance/recurring");
    }
    // The window excludes nothing it should keep and nothing outside leaks in.
    expect(items.every((i) => i.date >= addDays(today, -40) && i.date <= addDays(today, 40))).toBe(
      true,
    );
  });

  it("excludes paused and archived rules, archived policies and archived goals", () => {
    const paused = rule(addDays(today, 1));
    pauseRecurringRuleById(paused.id);
    const archived = createRecurringRule({
      type: "expense",
      accountId: paused.accountId,
      categoryId: paused.categoryId,
      amountMinor: 1000,
      frequency: "monthly",
      startDate: addDays(today, 1),
      note: "Old",
    });
    archiveRecurringRuleById(archived.id);
    archiveInsurancePolicyById(policy(addDays(today, 2)).id);
    archiveGoalById(
      createGoal({
        name: "Retired",
        kind: "other",
        targetAmountMinor: 1000,
        currency: "INR",
        targetDate: addDays(today, 3),
      }).id,
    );
    expect(getTimelineItems(today, addDays(today, 5))).toEqual([]);
  });

  it("includes goal target dates", () => {
    createGoal({
      name: "House",
      kind: "other",
      targetAmountMinor: 1000,
      currency: "INR",
      targetDate: addDays(today, 3),
    });
    expect(getTimelineItems(today, addDays(today, 5))).toMatchObject([
      { kind: "goal-target", title: "House target date", status: "upcoming" },
    ]);
  });

  it("stays within a query budget", () => {
    rule(addDays(today, -60));
    policy(today);
    expect(
      countQueries(() => getTimelineItems(addDays(today, -30), addDays(today, 30))),
    ).toBeLessThanOrEqual(6);
  });
});
