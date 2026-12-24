import type { ExerciseMode } from "../../gym-types";
import type { EntryTarget, PrescriptionKind } from "../../engine/types";
import {
  countFinishedWorkouts,
  findActiveWorkout,
  listEntriesWithExercises,
  listFinishedWorkoutDates,
  listSetsForEntries,
  listWorkoutSummaries,
} from "../../db/queries/gym/workouts";
import { requireDate, requireWorkout } from "./workout-rules";
import type { Workout, WorkoutDetail, WorkoutListRow, WorkoutSet } from "./workout-types";

/** Reading workouts: the live session, one workout in full, and history pages. */

/** The entry's `target_*` snapshot, or null when nothing was prescribed. */
export function entryTarget(entry: {
  mode: ExerciseMode;
  targetSets: number | null;
  targetReps: number | null;
  targetRepsMin: number | null;
  targetWeightKg: number | null;
  targetDurationSec: number | null;
  targetDistanceKm: number | null;
  targetRpe: number | null;
}): EntryTarget | null {
  const target: EntryTarget = {
    mode: entry.mode,
    sets: entry.targetSets,
    reps: entry.targetReps,
    repsMin: entry.targetRepsMin,
    weightKg: entry.targetWeightKg,
    durationSec: entry.targetDurationSec,
    distanceKm: entry.targetDistanceKm,
    targetRpe: entry.targetRpe,
  };
  const prescribed = Object.entries(target).some(([key, value]) => key !== "mode" && value != null);
  return prescribed ? target : null;
}

/** Three queries whatever the size: the workout, its entries + exercises, their sets. */
export function toDetail(workout: Workout): WorkoutDetail {
  const rows = listEntriesWithExercises(workout.id);
  const setsByEntry = new Map<number, WorkoutSet[]>();
  for (const set of listSetsForEntries(rows.map((row) => row.entry.id))) {
    const list = setsByEntry.get(set.workoutExerciseId) ?? [];
    list.push(set);
    setsByEntry.set(set.workoutExerciseId, list);
  }
  return {
    ...workout,
    entries: rows.map(({ entry, exercise }) => ({
      id: entry.id,
      exerciseId: entry.exerciseId,
      routineExerciseId: entry.routineExerciseId,
      position: entry.position,
      mode: entry.mode,
      supersetGroup: entry.supersetGroup,
      perSide: entry.perSide,
      isBodyweight: entry.isBodyweight,
      target: entryTarget(entry),
      restSec: entry.restSec,
      progressionPolicy: entry.progressionPolicy,
      prescriptionKind: entry.prescriptionKind as PrescriptionKind | null,
      prescriptionReason: entry.prescriptionReason,
      notes: entry.notes,
      exercise,
      sets: setsByEntry.get(entry.id) ?? [],
    })),
  };
}

/** The session in progress, if any. */
export function getActiveWorkout(): WorkoutDetail | null {
  const workout = findActiveWorkout();
  return workout ? toDetail(workout) : null;
}

export function getWorkout(id: number): WorkoutDetail {
  return toDetail(requireWorkout(id));
}

export interface ListWorkoutsOptions {
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
}

/** Finished workouts, newest first, one page — totals come from SQL. */
export function listWorkouts({ from, to, limit = 20, offset = 0 }: ListWorkoutsOptions = {}): {
  rows: WorkoutListRow[];
  total: number;
} {
  const pageSize = Math.min(Math.max(Math.floor(limit), 1), 200);
  const skip = Math.max(Math.floor(offset), 0);
  return {
    rows: listWorkoutSummaries({ from, to }, pageSize, skip),
    total: countFinishedWorkouts({ from, to }),
  };
}

/** Dates with a finished workout in [from, to], oldest first — calendars and streaks. */
export function listWorkoutDates(from: string, to: string): string[] {
  requireDate(from, "From date");
  requireDate(to, "To date");
  return listFinishedWorkoutDates(from, to);
}
