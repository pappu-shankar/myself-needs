import { describe, expect, it } from "vitest";
import { filterRules } from "./list";

const rule = (
  id: number,
  note: string | null,
  startDate: string,
  archivedAt: string | null = null,
) => ({
  id,
  note,
  type: "expense",
  startDate,
  accountName: "Checking",
  categoryName: "Rent",
  archivedAt,
});

describe("filterRules", () => {
  it("hides archived rules, orders by start date and searches note, account and category", () => {
    const rules = [
      rule(1, "Gym", "2026-03-01"),
      rule(2, "Rent", "2026-01-01"),
      rule(3, "Old", "2025-01-01", "2026-01-01"),
    ];
    expect(
      filterRules(rules, { query: "", status: "active", sort: "start" }).map((r) => r.id),
    ).toEqual([2, 1]);
    expect(
      filterRules(rules, { query: "gym", status: "all", sort: "note" }).map((r) => r.id),
    ).toEqual([1]);
    expect(
      filterRules([rule(4, null, "2026-01-01")], { query: "rent", status: "all", sort: "note" }),
    ).toHaveLength(1);
  });
});
