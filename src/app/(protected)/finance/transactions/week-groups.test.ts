import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { groupByWeek } from "./week-groups";

const labels = (dates: string[]) => groupByWeek(dates.map((date) => ({ date }))).map(([l]) => l);

describe("groupByWeek", () => {
  afterEach(() => {
    vi.useRealTimers();
    // Restores TZ exactly, including deleting it when it was unset; assigning
    // `undefined` back would store the string "undefined".
    vi.unstubAllEnvs();
  });

  describe("west of UTC, late on a Sunday evening", () => {
    beforeEach(() => {
      vi.stubEnv("TZ", "America/Los_Angeles");
      // Sunday 2026-12-20 23:30 in Los Angeles is already Monday 2026-12-21 in UTC.
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date("2026-12-21T07:30:00Z"));
    });

    it("labels the local week, not the UTC one", () => {
      expect(new Date().getDate()).toBe(20);
      expect(labels(["2026-12-20", "2026-12-14", "2026-12-13", "2026-12-06"])).toEqual([
        "This week",
        "Last week",
        "Week of 2026-11-30",
      ]);
    });
  });

  describe("east of UTC, early on a Monday morning", () => {
    beforeEach(() => {
      vi.stubEnv("TZ", "Asia/Kolkata");
      // Monday 2026-12-21 01:00 in India is still Sunday 2026-12-20 in UTC.
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date("2026-12-20T19:30:00Z"));
    });

    it("starts a new week at local midnight on Monday", () => {
      expect(new Date().getDate()).toBe(21);
      expect(labels(["2026-12-21", "2026-12-20", "2026-12-14"])).toEqual([
        "This week",
        "Last week",
      ]);
    });
  });

  it("takes an explicit today and keeps rows in the order they arrive", () => {
    const groups = groupByWeek(
      [{ date: "2026-03-04" }, { date: "2026-03-02" }, { date: "2026-02-28" }],
      "2026-03-05",
    );
    expect(groups).toEqual([
      ["This week", [{ date: "2026-03-04" }, { date: "2026-03-02" }]],
      ["Last week", [{ date: "2026-02-28" }]],
    ]);
  });
});
