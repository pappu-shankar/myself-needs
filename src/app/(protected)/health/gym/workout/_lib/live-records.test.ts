import { describe, expect, it } from "vitest";
import type { WorkoutDetailEntry, WorkoutSet } from "@/modules/health";
import type { ExerciseSession } from "@/modules/health/contracts";
import { liveRecords, toRecord } from "./live-records";

const set = (weightKg: number, reps: number): WorkoutSet =>
  ({
    id: 1,
    kind: "working",
    weightKg,
    reps,
    durationSec: null,
    distanceKm: null,
    rir: null,
    rpe: null,
    completed: true,
  }) as unknown as WorkoutSet;

const entry = (sets: WorkoutSet[]) =>
  ({
    id: 1,
    exerciseId: 9,
    mode: "reps",
    isBodyweight: false,
    target: null,
    sets,
  }) as unknown as WorkoutDetailEntry;

const settings = { e1rmFormula: "epley", weightUnit: "kg" } as const;
const workout = { id: 50, date: "2026-10-10" };

const past: ExerciseSession = {
  workoutId: 1,
  date: "2026-10-01",
  target: null,
  sets: [toRecord(set(80, 5))],
};

describe("toRecord", () => {
  it("keeps only what records are judged on", () => {
    expect(toRecord(set(80, 5))).toEqual({
      kind: "working",
      weightKg: 80,
      reps: 5,
      durationSec: null,
      distanceKm: null,
      rir: null,
      rpe: null,
      completed: true,
    });
  });
});

describe("liveRecords", () => {
  it("has nothing to beat for an exercise with no history", () => {
    const result = liveRecords([entry([set(100, 5)])], {}, workout, settings);
    expect(result.get(9)).toEqual([]);
  });

  it("finds a record when today beats the past", () => {
    const result = liveRecords([entry([set(100, 5)])], { 9: [past] }, workout, settings);
    expect(result.get(9)!.length).toBeGreaterThan(0);
  });

  it("finds none when today is lighter than the past", () => {
    const result = liveRecords([entry([set(60, 5)])], { 9: [past] }, workout, settings);
    expect(result.get(9)).toEqual([]);
  });
});
