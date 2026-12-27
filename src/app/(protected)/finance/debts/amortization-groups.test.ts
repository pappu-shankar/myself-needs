import { describe, expect, it } from "vitest";
import { groupByYear } from "./amortization-groups";

function rows(count: number) {
  let balance = count * 100;
  return Array.from({ length: count }, (_, i) => {
    const opening = balance;
    balance -= 100;
    return {
      period: i + 1,
      openingBalanceMinor: opening,
      interestMinor: 10,
      principalMinor: 100,
      closingBalanceMinor: balance,
    };
  });
}

describe("groupByYear", () => {
  it("folds twelve EMIs into a year, with a short last year", () => {
    const years = groupByYear(rows(26));
    expect(years.map((y) => [y.year, y.firstPeriod, y.lastPeriod, y.rows.length])).toEqual([
      [1, 1, 12, 12],
      [2, 13, 24, 12],
      [3, 25, 26, 2],
    ]);
  });

  it("totals interest and principal and keeps the year's closing balance", () => {
    const [first, , last] = groupByYear(rows(26));
    expect(first).toMatchObject({ interestMinor: 120, principalMinor: 1200 });
    expect(first.closingBalanceMinor).toBe(1400);
    expect(last.closingBalanceMinor).toBe(0);
  });

  it("returns nothing for an empty schedule", () => {
    expect(groupByYear([])).toEqual([]);
  });
});
