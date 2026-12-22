import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addDays, todayIso } from "@/lib/dates";
import { countQueries, setupTestDb, teardownTestDb } from "@/test/db";
import { ensureExerciseCatalog } from "./catalog";
import { eq } from "drizzle-orm";
import { getDb } from "@/modules/core/db/client";
import { gymExercises } from "../../db/schema/gym/exercises";
import { addRoutineEntry } from "./routines";
import { startWorkout } from "./session-plan";
import { archiveRoutine, createRoutine } from "./routines";
import { setScheduleOverride, setWeekdayRoutine } from "./schedule";
import { upsertReadinessCheckin } from "./readiness";
import { completeSet, finishWorkout } from "./workouts";
import { getTimelineItems } from "./timeline";

beforeEach(setupTestDb);
afterEach(teardownTestDb);

const today = todayIso();

function planEveryDay(name = "Push") {
  const routine = createRoutine({ name });
  for (let weekday = 0; weekday < 7; weekday++) setWeekdayRoutine(weekday, routine.id);
  return routine;
}

describe("health getTimelineItems", () => {
  it("is empty for an empty or inverted range", () => {
    expect(getTimelineItems(today, today)).toEqual([]);
    expect(getTimelineItems(addDays(today, 5), today)).toEqual([]);
  });

  it("plans workouts from today: due today, upcoming after, both range edges inclusive", () => {
    planEveryDay();
    const items = getTimelineItems(today, addDays(today, 2));
    expect(items.map((i) => [i.date, i.status, i.kind])).toEqual([
      [today, "due", "planned-workout"],
      [addDays(today, 1), "upcoming", "planned-workout"],
      [addDays(today, 2), "upcoming", "planned-workout"],
    ]);
  });

  it("does not plan the past", () => {
    planEveryDay();
    expect(getTimelineItems(addDays(today, -5), addDays(today, -1))).toEqual([]);
  });

  it("honours overrides, rest days and archived routines", () => {
    const routine = planEveryDay();
    setScheduleOverride(addDays(today, 1), null);
    expect(getTimelineItems(today, addDays(today, 1)).map((i) => i.date)).toEqual([today]);
    archiveRoutine(routine.id);
    expect(getTimelineItems(today, addDays(today, 3))).toEqual([]);
  });

  it("shows a finished workout as done and hides that day's plan", () => {
    const routine = planEveryDay();
    ensureExerciseCatalog();
    const exercise = getDb()
      .select({ id: gymExercises.id })
      .from(gymExercises)
      .where(eq(gymExercises.defaultMode, "reps"))
      .limit(1)
      .get()!;
    addRoutineEntry(routine.id, exercise.id, { sets: 1, reps: 5, weightKg: 50 });
    const workout = startWorkout({ routineId: routine.id, date: today });
    completeSet(workout.entries[0].sets[0].id, { weightKg: 50, reps: 5 });
    finishWorkout(workout.id);
    const items = getTimelineItems(today, today);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      kind: "workout",
      status: "done",
      href: `/health/gym/history/${workout.id}`,
    });
  });

  it("leaves out unfinished workouts and includes readiness check-ins", () => {
    startWorkout({ date: addDays(today, -1) });
    upsertReadinessCheckin(addDays(today, -2), {
      sleepQuality: 3,
      energy: 3,
      soreness: 3,
      stress: 3,
      motivation: 3,
    });
    const items = getTimelineItems(addDays(today, -3), addDays(today, -1));
    expect(items.map((i) => [i.date, i.kind, i.status])).toEqual([
      [addDays(today, -2), "check-in", "done"],
    ]);
  });

  it("stays within a query budget for a six-week range", () => {
    planEveryDay();
    const queries = countQueries(() => getTimelineItems(today, addDays(today, 41)));
    expect(queries).toBeLessThanOrEqual(20);
  });
});
