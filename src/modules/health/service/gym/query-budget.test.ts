import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { getDb } from "@/modules/core/db/client";
import { addDays, todayIso } from "@/lib/dates";
import { countQueries, setupTestDb, teardownTestDb } from "@/test/db";
import { listExercisesByCatalogKeys } from "../../db/queries/gym/analytics";
import { gymExercises } from "../../db/schema/gym/exercises";
import { LIFT_CATALOG_KEYS } from "../../engine/strength";
import { createMedication, getTodaysMedications, logMedicationDose } from "../medications";
import {
  getBodyOverview,
  getTrainingMaxSuggestion,
  getTrainingMaxSuggestions,
  getWorkoutSummary,
} from "./analytics";
import { ensureExerciseCatalog } from "./catalog";
import { buildGymSnapshot } from "./insights/snapshot";
import { addMeasurements, getMeasurementSeries } from "./measurements";
import { addRoutineEntry, createRoutine, getRoutine, listRoutineDetails } from "./routines";
import { startWorkout } from "./session-plan";
import { listTrainingMaxes, listTrainingMaxHistories, setTrainingMax } from "./training-maxes";
import { logBodyweight } from "./vitals";
import { completeSet, finishWorkout, getActiveWorkout } from "./workouts";

beforeEach(setupTestDb);
afterEach(teardownTestDb);

const today = todayIso();

function exerciseIds(count: number): number[] {
  ensureExerciseCatalog();
  const rows = getDb()
    .select({ id: gymExercises.id })
    .from(gymExercises)
    .where(eq(gymExercises.defaultMode, "reps"))
    .limit(count)
    .all();
  return rows.map((row) => row.id);
}

function routineWith(ids: readonly number[], name = "Push") {
  const routine = createRoutine({ name });
  for (const id of ids) addRoutineEntry(routine.id, id, { sets: 1, reps: 5, weightKg: 50 });
  return routine;
}

function session(routineId: number, daysAgo: number): number {
  const workout = startWorkout({ routineId, date: addDays(today, -daysAgo) });
  for (const entry of workout.entries) {
    for (const set of entry.sets) completeSet(set.id, { weightKg: 50, reps: 5 });
  }
  finishWorkout(workout.id);
  return workout.id;
}

describe("health query budgets", () => {
  it("counts today's doses in a fixed number of queries", () => {
    const add = (name: string) => {
      const medication = createMedication({ name, startDate: "2026-01-01" });
      logMedicationDose(medication.id, today);
    };
    add("A");
    const few = countQueries(() => getTodaysMedications(today));
    ["B", "C", "D"].forEach(add);
    expect(countQueries(() => getTodaysMedications(today))).toBe(few);
    expect(getTodaysMedications(today).map((m) => m.dosesLoggedToday)).toEqual([1, 1, 1, 1]);
  });

  it("loads routines with their entries without a query per routine", () => {
    const ids = exerciseIds(2);
    routineWith(ids, "A");
    const few = countQueries(() => listRoutineDetails());
    const snapshotFew = countQueries(() => buildGymSnapshot(today));
    routineWith(ids, "B");
    routineWith([], "C");
    expect(countQueries(() => listRoutineDetails())).toBe(few);
    expect(countQueries(() => buildGymSnapshot(today))).toBe(snapshotFew);
    for (const detail of listRoutineDetails()) {
      expect(detail.entries).toEqual(getRoutine(detail.id).entries);
    }
  });

  it("reads training max histories and suggestions in a fixed number of queries", () => {
    const ids = exerciseIds(3);
    session(routineWith(ids).id, 2);
    const tm = (exerciseId: number, day: number) =>
      setTrainingMax({ exerciseId, trainingMaxKg: 50 + day, effectiveFrom: addDays(today, -day) });
    for (const id of ids) [3, 1, 2].forEach((day) => tm(id, day));
    const read = (some: number[]) => () => {
      listTrainingMaxHistories(some);
      getTrainingMaxSuggestions(some);
    };
    expect(countQueries(read(ids))).toBe(countQueries(read(ids.slice(0, 1))));
    const histories = listTrainingMaxHistories(ids, 2);
    const suggestions = getTrainingMaxSuggestions(ids);
    for (const id of ids) {
      expect(histories[id]).toEqual(listTrainingMaxes(id, { limit: 2 }));
      expect(suggestions[id]).toEqual(getTrainingMaxSuggestion(id));
    }
  });

  it("summarises a workout without a query per exercise", () => {
    const [a, b, c, d] = exerciseIds(4);
    const small = routineWith([a], "Small");
    const large = routineWith([a, b, c, d], "Large");
    session(large.id, 5);
    const one = session(small.id, 3);
    const four = session(large.id, 1);
    expect(countQueries(() => getWorkoutSummary(four))).toBe(
      countQueries(() => getWorkoutSummary(one)),
    );
  });

  it("builds the body overview without a query per session or site", () => {
    ensureExerciseCatalog();
    const keys = (["bench", "squat", "pullup"] as const).map((lift) => LIFT_CATALOG_KEYS[lift][0]);
    const ids = listExercisesByCatalogKeys(keys).map((row) => row.id);
    expect(ids).toHaveLength(3);
    const routine = routineWith(ids);
    logBodyweight(addDays(today, -30), 80);
    session(routine.id, 20);
    addMeasurements({ date: today, entries: [{ site: "waist", value: 80 }] });
    const few = countQueries(() => getBodyOverview(today));
    session(routine.id, 10);
    session(routine.id, 5);
    addMeasurements({ date: today, entries: [{ site: "neck", value: 38 }] });
    expect(countQueries(() => getBodyOverview(today))).toBe(few);
    for (const { site, points } of getBodyOverview(today).measurements.series) {
      expect(points).toEqual(getMeasurementSeries(site));
    }
  });

  it("starts nothing when the weigh-in is rejected", () => {
    expect(() => startWorkout({ bodyweightKg: 5 })).toThrow("Body weight");
    expect(getActiveWorkout()).toBeNull();
  });
});
