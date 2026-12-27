import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  buildWeeklySummary,
  dosesPerDay,
  lastSevenDates,
  tallyDoses,
  weekWindows,
  type WeeklySummaryInput,
} from "./weekly-summary";

const nothing: WeeklySummaryInput = {
  currency: "INR",
  spendMinor: Array(9).fill(0),
  hasEarlierSpend: false,
  workouts: { current: 0, previous: 0 },
  doses: { taken: 0, scheduled: 0, unscheduled: 0 },
  contributions: { totalMinor: 0, goalCount: 0 },
};

function text(input: Partial<WeeklySummaryInput>): string[] {
  return buildWeeklySummary({ ...nothing, ...input }).map((line) => line.text);
}

/** This week then the earlier ones (newest first), in rupees. */
function spend(current: number | null, ...previous: (number | null)[]) {
  return [current, ...previous].map((value) => (value === null ? null : value * 100));
}

describe("week windows", () => {
  const original = process.env.TZ;
  afterAll(() => {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  });

  describe.each([
    ["Asia/Kolkata", -330],
    ["America/New_York", 300],
    ["Pacific/Auckland", -780],
  ])("in %s", (zone, offset) => {
    beforeAll(() => {
      process.env.TZ = zone;
    });

    it("really runs in that zone", () => {
      expect(new Date(2026, 0, 1).getTimezoneOffset()).toBe(offset);
    });

    it("counts seven days including today, across a year end", () => {
      const windows = weekWindows("2027-01-03");
      expect(windows).toHaveLength(9);
      expect(windows[0]).toEqual({ from: "2026-12-28", to: "2027-01-03" });
      expect(windows[1]).toEqual({ from: "2026-12-21", to: "2026-12-27" });
      expect(windows[8]).toEqual({ from: "2026-11-02", to: "2026-11-08" });
      expect(lastSevenDates("2027-01-03")).toEqual([
        "2027-01-03",
        "2027-01-02",
        "2027-01-01",
        "2026-12-31",
        "2026-12-30",
        "2026-12-29",
        "2026-12-28",
      ]);
    });

    it("does not lose or repeat a day over a clock change", () => {
      const windows = weekWindows("2026-03-12");
      expect(windows[0]).toEqual({ from: "2026-03-06", to: "2026-03-12" });
      expect(windows[1].to).toBe("2026-03-05");
    });
  });
});

describe("spending line", () => {
  const usual = [1000, 1000, 1000, 1000];

  it("says how far above or below the usual week it is", () => {
    expect(text({ spendMinor: spend(1500, ...usual) })).toEqual([
      "You spent ₹1,500, ₹500 more than your usual ₹1,000 a week.",
    ]);
    expect(text({ spendMinor: spend(400, ...usual) })).toEqual([
      "You spent ₹400, ₹600 less than your usual ₹1,000 a week.",
    ]);
  });

  it("calls a small difference about the same", () => {
    expect(text({ spendMinor: spend(1050, ...usual) })[0]).toContain("about the same");
    expect(text({ spendMinor: spend(1060, ...usual) })[0]).toContain("more than");
  });

  it("formats in the base currency's own locale", () => {
    expect(text({ currency: "USD", spendMinor: spend(123456, ...usual) })[0]).toContain(
      "You spent $123,456,",
    );
  });

  it("uses the median, so one large week does not move it", () => {
    expect(text({ spendMinor: spend(300, 100, 200, 400, 90_000) })[0]).toContain("usual ₹300");
  });

  it("is left out with fewer than four weeks of history", () => {
    expect(text({ spendMinor: spend(500, 100, 100, 100, 0, 0, 0, 0, 0) })).toEqual([]);
  });

  it("counts empty weeks as real once there is older spending", () => {
    expect(
      text({ spendMinor: spend(500, 100, 100, 100, 0, 0, 0, 0, 0), hasEarlierSpend: true }),
    ).toEqual(["You spent ₹500. Most weeks have no recorded spending."]);
  });

  it("counts a gap between spending weeks as a zero week", () => {
    expect(text({ spendMinor: spend(100, 0, 0, 100, 100, 0, 0, 0, 0) })[0]).toContain("usual ₹50");
  });

  it("says when nothing was recorded", () => {
    expect(text({ spendMinor: spend(0, ...usual) })).toEqual([
      "No spending recorded. Your usual week is ₹1,000.",
    ]);
  });

  it("stays quiet when a week could not be converted", () => {
    expect(text({ spendMinor: spend(null, ...usual) })).toEqual([]);
    expect(text({ spendMinor: spend(10, 100, null, 100, 100) })).toEqual([]);
  });
});

describe("workout line", () => {
  const line = (current: number, previous: number) => text({ workouts: { current, previous } })[0];

  it("compares with the week before", () => {
    expect(line(1, 0)).toBe("1 workout completed, none the week before.");
    expect(line(3, 1)).toBe("3 workouts completed, 2 more than the week before.");
    expect(line(1, 2)).toBe("1 workout completed, 1 fewer than the week before.");
    expect(line(2, 2)).toBe("2 workouts completed, the same as the week before.");
    expect(line(0, 2)).toBe("No workouts completed, after 2 the week before.");
    expect(line(0, 0)).toBeUndefined();
  });
});

describe("medication doses", () => {
  it("reads only unambiguous schedules", () => {
    expect(dosesPerDay("daily")).toBe(1);
    expect(dosesPerDay("Once  daily")).toBe(1);
    expect(dosesPerDay("twice a day")).toBe(2);
    expect(dosesPerDay("3x daily")).toBe(3);
    for (const other of [
      null,
      "",
      "once",
      "twice",
      "1x",
      "weekly",
      "as needed",
      "4 times daily",
      "twice weekly",
    ]) {
      expect(dosesPerDay(other)).toBeNull();
    }
  });

  it("caps extras and does not count today's missing dose as missed", () => {
    const med = (dosesLoggedToday: number, frequency = "twice daily") => ({
      frequency,
      dosesLoggedToday,
    });
    expect(tallyDoses([[med(1)], [med(5)], [med(0)], [med(2, "weekly")]])).toEqual({
      taken: 3,
      scheduled: 5,
      unscheduled: 2,
    });
  });

  it("words one, several and unscheduled doses", () => {
    const line = (taken: number, scheduled: number, unscheduled = 0) =>
      text({ doses: { taken, scheduled, unscheduled } })[0];
    expect(line(1, 1)).toBe("1 of 1 scheduled medication dose logged.");
    expect(line(0, 6)).toBe("0 of 6 scheduled medication doses logged.");
    expect(line(2, 2, 1)).toBe(
      "2 of 2 scheduled medication doses logged, plus 1 dose of medication without a daily schedule.",
    );
    expect(line(0, 0, 3)).toBe("3 doses of medication without a daily schedule logged.");
  });
});

describe("goal line and ordering", () => {
  it("reports contributions, or nothing when unconvertible", () => {
    expect(text({ contributions: { totalMinor: 500_000, goalCount: 1 } })).toEqual([
      "You added ₹5,000 towards 1 goal.",
    ]);
    expect(text({ contributions: { totalMinor: null, goalCount: 2 } })).toEqual([]);
  });

  it("is empty with no data, and keeps a fixed order with all of it", () => {
    expect(buildWeeklySummary(nothing)).toEqual([]);
    const lines = buildWeeklySummary({
      ...nothing,
      spendMinor: spend(1, 1, 1, 1, 1),
      workouts: { current: 1, previous: 1 },
      doses: { taken: 1, scheduled: 1, unscheduled: 0 },
      contributions: { totalMinor: 100, goalCount: 2 },
    });
    expect(lines.map((l) => l.key)).toEqual(["spending", "workouts", "medication", "goals"]);
  });
});
