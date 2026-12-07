import { describe, expect, it } from "vitest";
import type { Insight, InsightSeverity } from "../domain/insights/types";
import {
  attributionHeadline,
  gettingStartedProgress,
  savingsRateOf,
  sharePercent,
  topInsights,
} from "./overview";

const insight = (id: string, severity: InsightSeverity) => ({ id, severity }) as Insight;

describe("finance overview arithmetic", () => {
  it("takes the most severe insights, keeping ties in order", () => {
    const list = [
      insight("a", "info"),
      insight("b", "warning"),
      insight("c", "critical"),
      insight("d", "warning"),
      insight("e", "action"),
    ];
    expect(topInsights(list).map((i) => i.id)).toEqual(["c", "e", "b"]);
    expect(list[0].id).toBe("a");
  });

  it("rounds shares by magnitude and has none of nothing", () => {
    expect(sharePercent(1, 3)).toBe("33%");
    expect(sharePercent(-2, 3)).toBe("67%");
    expect(sharePercent(5, 0)).toBe("—");
  });

  it("has a savings rate only with income", () => {
    expect(savingsRateOf(100, 40)).toBe(0.6);
    expect(savingsRateOf(0, 40)).toBeNull();
  });

  it("states only the headline figures whose inputs are known", () => {
    const known = (minor: number) => ({ minor, known: true });
    const parts = {
      income: known(100),
      spending: known(-40),
      tax: known(-10),
      investmentGain: known(7),
      propertyGain: known(3),
    };
    expect(attributionHeadline(parts)).toEqual({ savedMinor: 50, marketsMinor: 10 });
    expect(
      attributionHeadline({
        ...parts,
        income: { minor: 100, known: false },
        investmentGain: { minor: 7, known: false },
      }),
    ).toEqual({ savedMinor: null, marketsMinor: null });
  });

  it("shows getting started until every step is done or it is dismissed", () => {
    const all = {
      accountCount: 1,
      categoryCount: 1,
      transactionCount: 1,
      budgetCount: 1,
      dismissed: false,
    };
    expect(gettingStartedProgress(all).show).toBe(false);
    const partial = gettingStartedProgress({ ...all, budgetCount: 0 });
    expect(partial.show).toBe(true);
    expect(partial.done).toEqual({
      accounts: true,
      categories: true,
      transactions: true,
      budgets: false,
    });
    expect(gettingStartedProgress({ ...all, budgetCount: 0, dismissed: true }).show).toBe(false);
  });
});
