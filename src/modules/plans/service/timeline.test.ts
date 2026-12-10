import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addDays, todayIso } from "@/lib/dates";
import { countQueries, setupTestDb, teardownTestDb } from "@/test/db";
import { createGoal } from "./goals";
import { getTimelineItems } from "./timeline";

beforeEach(setupTestDb);
afterEach(teardownTestDb);

const today = todayIso();

describe("plans getTimelineItems", () => {
  it("includes both range edges and excludes dates outside and undated goals", () => {
    createGoal({ name: "Edge start", type: "other", targetDate: "2026-03-01" });
    createGoal({ name: "Edge end", type: "other", targetDate: "2026-03-31" });
    createGoal({ name: "Before", type: "other", targetDate: "2026-02-28" });
    createGoal({ name: "After", type: "other", targetDate: "2026-04-01" });
    createGoal({ name: "Undated", type: "other" });
    expect(getTimelineItems("2026-03-01", "2026-03-31").map((i) => i.title)).toEqual([
      "Edge start target date",
      "Edge end target date",
    ]);
  });

  it("is empty for an empty or inverted range", () => {
    createGoal({ name: "Goal", type: "other", targetDate: "2026-03-10" });
    expect(getTimelineItems("2026-04-01", "2026-04-30")).toEqual([]);
    expect(getTimelineItems("2026-03-31", "2026-03-01")).toEqual([]);
  });

  it("marks status by date and progress, and leaves mirrored finance goals to finance", () => {
    createGoal({ name: "Past", type: "other", targetDate: addDays(today, -2) });
    createGoal({ name: "Soon", type: "other", targetDate: addDays(today, 2) });
    createGoal({
      name: "Finished",
      type: "other",
      targetDate: addDays(today, -1),
      progressPercent: 100,
    });
    createGoal({
      name: "Mirrored",
      type: "financial",
      targetDate: addDays(today, 1),
      financeGoalId: 1,
    });
    const items = getTimelineItems(addDays(today, -3), addDays(today, 3));
    expect(items.map((i) => [i.title, i.status])).toEqual([
      ["Past target date", "due"],
      ["Finished target date", "done"],
      ["Soon target date", "upcoming"],
    ]);
  });

  it("reads in one query", () => {
    createGoal({ name: "Goal", type: "other", targetDate: today });
    expect(countQueries(() => getTimelineItems(today, today))).toBeLessThanOrEqual(2);
  });
});
