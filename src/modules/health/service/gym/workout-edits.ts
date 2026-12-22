import { DomainError } from "@/modules/core/errors";
import { getDb } from "@/modules/core/db/client";
import { nowLocalDateTime } from "@/lib/dates";
import { TRACKED_BY, type ExerciseMode, type TrackedBy } from "../../gym-types";
import {
  appendEntryTree,
  appendSet,
  deleteEntryRow,
  deleteSetRow,
  findExerciseDefaults,
  findLastSet,
  listEntryIds,
  setEntryPositions,
  updateEntryRow,
  updateSetRow,
  type GymWorkoutEntry,
  fillEmptyWeightsAfter,
} from "../../db/queries/gym/workouts";
import {
  cleanNotes,
  requireEntry,
  requireRange,
  requireSet,
  requireWorkout,
  setPatch,
  validateSetValues,
} from "./workout-rules";
import type { SetValues, WorkoutSet } from "./workout-types";

/** Editing a workout's exercises and sets, live or from history. */

// Entries

export interface AddEntryOptions {
  /** Defaults to the exercise's own mode. */
  mode?: ExerciseMode;
  perSide?: boolean;
  supersetGroup?: number | null;
  restSec?: number | null;
  notes?: string | null;
}

/** Appends an exercise with one empty working set to fill in. */
export function addWorkoutEntry(
  workoutId: number,
  exerciseId: number,
  opts: AddEntryOptions = {},
): GymWorkoutEntry {
  requireWorkout(workoutId);
  const exercise = findExerciseDefaults(exerciseId);
  if (!exercise) throw new DomainError("That exercise no longer exists.");
  requireRange(opts.restSec, "Rest", 0, Infinity, true);
  requireRange(opts.supersetGroup, "Superset group", 1, Infinity, true);
  return appendEntryTree(workoutId, {
    entry: {
      exerciseId,
      mode: opts.mode ?? exercise.defaultMode,
      perSide: opts.perSide ?? false,
      isBodyweight: exercise.isBodyweight,
      supersetGroup: opts.supersetGroup ?? null,
      restSec: opts.restSec ?? null,
      notes: cleanNotes(opts.notes),
    },
    sets: [{ kind: "working" }],
  });
}

export function removeWorkoutEntry(entryId: number): void {
  requireEntry(entryId);
  deleteEntryRow(entryId);
}

/** `orderedIds` must be exactly the workout's entries, in their new order. */
export function reorderWorkoutEntries(workoutId: number, orderedIds: readonly number[]): void {
  requireWorkout(workoutId);
  const current = listEntryIds(workoutId);
  const given = new Set(orderedIds);
  if (
    given.size !== orderedIds.length ||
    given.size !== current.length ||
    !current.every((id) => given.has(id))
  ) {
    throw new DomainError("The exercise list changed — reload and try again.");
  }
  setEntryPositions(orderedIds);
}

export interface EntryPatch {
  notes?: string | null;
  restSec?: number | null;
  supersetGroup?: number | null;
}

export function updateWorkoutEntry(entryId: number, patch: EntryPatch): GymWorkoutEntry {
  requireEntry(entryId);
  requireRange(patch.restSec, "Rest", 0, Infinity, true);
  requireRange(patch.supersetGroup, "Superset group", 1, Infinity, true);
  const values: Partial<GymWorkoutEntry> = {};
  if (patch.notes !== undefined) values.notes = cleanNotes(patch.notes);
  if (patch.restSec !== undefined) values.restSec = patch.restSec;
  if (patch.supersetGroup !== undefined) values.supersetGroup = patch.supersetGroup;
  if (Object.keys(values).length === 0) return requireEntry(entryId);
  return updateEntryRow(entryId, values);
}

// Sets

/** A new set pre-filled from the entry's last one (values, not its completion or effort). */
export function addSet(entryId: number, values: SetValues = {}): WorkoutSet {
  requireEntry(entryId);
  validateSetValues(values);
  const last = findLastSet(entryId);
  return appendSet(entryId, {
    kind: last?.kind ?? "working",
    weightKg: last?.weightKg ?? null,
    reps: last?.reps ?? null,
    durationSec: last?.durationSec ?? null,
    distanceKm: last?.distanceKm ?? null,
    ...setPatch(values),
  });
}

export function updateSet(setId: number, values: SetValues): WorkoutSet {
  const set = requireSet(setId);
  validateSetValues(values);
  const patch = setPatch(values);
  if (Object.keys(patch).length === 0) return set;
  return updateSetRow(setId, patch);
}

export interface CompleteSetValues extends SetValues {
  trackedBy?: TrackedBy;
  /** Camera-tracked: average range of motion, 0–100. */
  romScore?: number | null;
}

/** Logs the set as done now, saving whatever values come with it. */
export function completeSet(setId: number, values: CompleteSetValues = {}): WorkoutSet {
  requireSet(setId);
  validateSetValues(values);
  if (values.trackedBy !== undefined && !TRACKED_BY.includes(values.trackedBy)) {
    throw new DomainError("Unknown rep-tracking source.");
  }
  requireRange(values.romScore, "Range of motion score", 0, 100);
  // The set and the weight it carries down to later sets land together.
  return getDb().transaction(() => {
    const done = updateSetRow(setId, {
      ...setPatch(values),
      ...(values.trackedBy !== undefined ? { trackedBy: values.trackedBy } : {}),
      ...(values.romScore !== undefined ? { romScore: values.romScore } : {}),
      completed: true,
      completedAt: nowLocalDateTime(),
    });
    if (done.weightKg !== null && done.weightKg > 0) fillEmptyWeightsAfter(done, done.weightKg);
    return done;
  });
}

export function uncompleteSet(setId: number): WorkoutSet {
  requireSet(setId);
  return updateSetRow(setId, { completed: false, completedAt: null });
}

export function deleteSet(setId: number): void {
  requireSet(setId);
  deleteSetRow(setId);
}
