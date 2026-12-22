import { DomainError } from "@/modules/core/errors";
import { addDays, daysBetween, nowLocalDateTime } from "@/lib/dates";
import type { ExerciseMode, ProgressionPolicy } from "../../gym-types";
import type { EntryTarget, PlannedSet, PrescriptionKind } from "../../engine/types";
import {
  countCompletedSets,
  deleteWorkoutRow,
  findActiveWorkout,
  insertWorkoutTree,
  updateWorkoutRow,
} from "../../db/queries/gym/workouts";
import { toDetail } from "./workout-reads";
import {
  cleanNotes,
  requireDate,
  requireDateTime,
  requireName,
  requireRange,
  requireSessionRpe,
  requireWorkout,
  validateSetValues,
} from "./workout-rules";
import type { Workout, WorkoutDetail } from "./workout-types";

/**
 * The live session and its history edits: one workout at a time in progress,
 * entries snapshot what was prescribed, and only completed sets count. Starting
 * a session from a routine (prescriptions) is composed on top of
 * `createWorkout`. See docs/prd/health/gym.md.
 */

export type {
  Workout,
  WorkoutDetail,
  WorkoutDetailEntry,
  WorkoutListRow,
  WorkoutSet,
} from "./workout-types";
export {
  entryTarget,
  getActiveWorkout,
  getWorkout,
  listWorkoutDates,
  listWorkouts,
} from "./workout-reads";
export {
  addSet,
  addWorkoutEntry,
  completeSet,
  deleteSet,
  removeWorkoutEntry,
  reorderWorkoutEntries,
  uncompleteSet,
  updateSet,
  updateWorkoutEntry,
} from "./workout-edits";

// Creating

export interface NewWorkoutEntryInput {
  exerciseId: number;
  routineExerciseId: number | null;
  mode: ExerciseMode;
  supersetGroup: number | null;
  perSide: boolean;
  isBodyweight: boolean;
  target: EntryTarget;
  restSec: number | null;
  progressionPolicy: ProgressionPolicy | null;
  prescriptionKind: PrescriptionKind | null;
  prescriptionReason: string | null;
  notes: string | null;
  sets: PlannedSet[];
}

export interface NewWorkoutInput {
  date: string;
  /** Local `YYYY-MM-DDTHH:mm:ss`. */
  startedAt: string;
  routineId: number | null;
  name: string;
  programId: number | null;
  programWeek: number | null;
  entries: NewWorkoutEntryInput[];
}

/**
 * Opens a session with its prescribed entries and sets in one transaction.
 * Only one workout may be in progress at a time.
 */
export function createWorkout(input: NewWorkoutInput): WorkoutDetail {
  requireDate(input.date);
  requireDateTime(input.startedAt, "Start time");
  const name = requireName(input.name);
  requireRange(input.programWeek, "Program week", 1, Infinity, true);
  for (const entry of input.entries) {
    requireRange(entry.restSec, "Rest", 0, Infinity, true);
    for (const set of entry.sets) validateSetValues(set);
  }
  if (findActiveWorkout()) {
    throw new DomainError("Finish or discard the workout in progress first.");
  }
  const created = insertWorkoutTree(
    {
      date: input.date,
      startedAt: input.startedAt,
      routineId: input.routineId,
      name,
      programId: input.programId,
      programWeek: input.programWeek,
    },
    input.entries.map((entry) => ({
      entry: {
        exerciseId: entry.exerciseId,
        routineExerciseId: entry.routineExerciseId,
        mode: entry.mode,
        supersetGroup: entry.supersetGroup,
        perSide: entry.perSide,
        isBodyweight: entry.isBodyweight,
        targetSets: entry.target.sets,
        targetReps: entry.target.reps,
        targetRepsMin: entry.target.repsMin,
        targetWeightKg: entry.target.weightKg,
        targetDurationSec: entry.target.durationSec,
        targetDistanceKm: entry.target.distanceKm,
        targetRpe: entry.target.targetRpe,
        restSec: entry.restSec,
        progressionPolicy: entry.progressionPolicy,
        prescriptionKind: entry.prescriptionKind,
        prescriptionReason: entry.prescriptionReason,
        notes: cleanNotes(entry.notes),
      },
      sets: entry.sets.map((set) => ({
        kind: set.kind,
        weightKg: set.weightKg,
        reps: set.reps,
        durationSec: set.durationSec,
        distanceKm: set.distanceKm,
      })),
    })),
  );
  return toDetail(created);
}

// Finishing and history edits

export interface FinishWorkoutInput {
  sessionRpe?: number | null;
  notes?: string | null;
  /** Local `YYYY-MM-DDTHH:mm:ss`; defaults to now. */
  finishedAt?: string;
}

/** Closes the session. Sets left uncompleted stay, marked as not done. */
export function finishWorkout(id: number, input: FinishWorkoutInput = {}): Workout {
  const workout = requireWorkout(id);
  if (workout.finishedAt) throw new DomainError("This workout is already finished.");
  requireSessionRpe(input.sessionRpe);
  const finishedAt = input.finishedAt ?? nowLocalDateTime();
  requireDateTime(finishedAt, "Finish time");
  if (finishedAt < workout.startedAt) {
    throw new DomainError("A workout can't finish before it started.");
  }
  if (countCompletedSets(id) === 0) {
    throw new DomainError(
      "Complete at least one set before finishing — or discard the workout if you didn't train.",
    );
  }
  return updateWorkoutRow(id, {
    finishedAt,
    ...(input.sessionRpe !== undefined ? { sessionRpe: input.sessionRpe } : {}),
    ...(input.notes !== undefined ? { notes: cleanNotes(input.notes) } : {}),
  });
}

/** Throws away the session in progress. Finished workouts are deleted from history instead. */
export function discardWorkout(id: number): void {
  const workout = requireWorkout(id);
  if (workout.finishedAt) {
    throw new DomainError("Only a workout in progress can be discarded — delete it from history.");
  }
  deleteWorkoutRow(id);
}

export function deleteWorkout(id: number): void {
  requireWorkout(id);
  deleteWorkoutRow(id);
}

export interface WorkoutMetaPatch {
  name?: string;
  date?: string;
  notes?: string | null;
  sessionRpe?: number | null;
}

/** Same clock time, `days` later (or earlier). */
function shiftDateTime(value: string, days: number): string {
  return `${addDays(value.slice(0, 10), days)}${value.slice(10)}`;
}

/**
 * Edits a workout's details from history. Moving it to another date moves its
 * start/finish times with it, so duration and time-of-day stay intact.
 */
export function updateWorkoutMeta(id: number, patch: WorkoutMetaPatch): Workout {
  const workout = requireWorkout(id);
  const values: Partial<Workout> = {};
  if (patch.name !== undefined) values.name = requireName(patch.name);
  if (patch.notes !== undefined) values.notes = cleanNotes(patch.notes);
  if (patch.sessionRpe !== undefined) {
    requireSessionRpe(patch.sessionRpe);
    values.sessionRpe = patch.sessionRpe;
  }
  if (patch.date !== undefined && patch.date !== workout.date) {
    requireDate(patch.date);
    const days = daysBetween(workout.date, patch.date);
    values.date = patch.date;
    values.startedAt = shiftDateTime(workout.startedAt, days);
    if (workout.finishedAt) values.finishedAt = shiftDateTime(workout.finishedAt, days);
  }
  if (Object.keys(values).length === 0) return workout;
  return updateWorkoutRow(id, values);
}
