import { describe, expect, it } from "vitest";
import {
  buildMonthGrid,
  calendarHref,
  groupByDay,
  parseDayParam,
  parseMonthParam,
  shiftMonth,
} from "./month";

describe("parseMonthParam", () => {
  it("accepts a real month and rejects everything else", () => {
    expect(parseMonthParam("2026-03", "2026-12")).toBe("2026-03");
    expect(parseMonthParam(["2026-03", "x"], "2026-12")).toBe("2026-03");
    for (const bad of [
      undefined,
      "",
      "2026-13",
      "2026-00",
      "2026-3",
      "abc",
      "1999-12",
      "2101-01",
    ]) {
      expect(parseMonthParam(bad, "2026-12")).toBe("2026-12");
    }
  });
});

describe("parseDayParam", () => {
  it("keeps only real days of the month", () => {
    expect(parseDayParam("2024-02-29", "2024-02")).toBe("2024-02-29");
    expect(parseDayParam("2026-02-29", "2026-02")).toBeNull();
    expect(parseDayParam("2026-03-01", "2026-02")).toBeNull();
    expect(parseDayParam(undefined, "2026-02")).toBeNull();
  });
});

describe("shiftMonth", () => {
  it("crosses year boundaries and clamps to the supported years", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2100-12", 1)).toBe("2100-12");
    expect(shiftMonth("2000-01", -1)).toBe("2000-01");
  });
});

describe("buildMonthGrid", () => {
  it("starts on Monday and pads to whole weeks", () => {
    // 1 Dec 2026 is a Tuesday; 31 Dec is a Thursday.
    const grid = buildMonthGrid("2026-12");
    expect(grid.gridFrom).toBe("2026-11-30");
    expect(grid.gridTo).toBe("2027-01-03");
    expect(grid.weeks).toHaveLength(5);
    expect(grid.weeks.every((week) => week.length === 7)).toBe(true);
  });

  it("handles a month that starts on Monday and ends on Sunday", () => {
    // February 2027 is exactly four weeks, Monday 1st to Sunday 28th.
    const grid = buildMonthGrid("2027-02");
    expect(grid.gridFrom).toBe("2027-02-01");
    expect(grid.gridTo).toBe("2027-02-28");
    expect(grid.weeks).toHaveLength(4);
  });

  it("knows leap years", () => {
    expect(buildMonthGrid("2024-02").last).toBe("2024-02-29");
    expect(buildMonthGrid("2026-02").last).toBe("2026-02-28");
    expect(buildMonthGrid("2100-02").last).toBe("2100-02-28");
  });

  it("can need six weeks", () => {
    // 1 Mar 2026 is a Sunday, so the grid reaches back to Monday 23 Feb.
    expect(buildMonthGrid("2026-03").weeks).toHaveLength(6);
    expect(buildMonthGrid("2025-06").weeks).toHaveLength(6);
  });
});

describe("groupByDay", () => {
  it("groups and puts due before upcoming before done", () => {
    const base = { module: "finance", kind: "k", href: "/x", id: "1" } as const;
    const grouped = groupByDay([
      { ...base, date: "2026-12-01", title: "B", status: "done" },
      { ...base, date: "2026-12-01", title: "A", status: "upcoming" },
      { ...base, date: "2026-12-01", title: "C", status: "due" },
    ]);
    expect(grouped.get("2026-12-01")?.map((i) => i.title)).toEqual(["C", "A", "B"]);
  });
});

describe("calendarHref", () => {
  it("keeps state in the URL", () => {
    expect(calendarHref("2026-12")).toBe("/calendar?month=2026-12");
    expect(calendarHref("2026-12", "2026-12-07")).toBe("/calendar?month=2026-12&day=2026-12-07");
  });
});
