import { describe, expect, it } from "vitest";
import { filterGoals, parseGoalStatus } from "./list";

const goals = [
  { id: 1, archivedAt: null },
  { id: 2, archivedAt: "2026-12-01" },
];

describe("goal list status", () => {
  it("defaults to active and ignores unknown values", () => {
    expect(parseGoalStatus(undefined)).toBe("active");
    expect(parseGoalStatus("nonsense")).toBe("active");
    expect(parseGoalStatus(["archived", "all"])).toBe("archived");
  });

  it("filters by archived state", () => {
    expect(filterGoals(goals, "active").map((g) => g.id)).toEqual([1]);
    expect(filterGoals(goals, "archived").map((g) => g.id)).toEqual([2]);
    expect(filterGoals(goals, "all").map((g) => g.id)).toEqual([1, 2]);
  });
});
