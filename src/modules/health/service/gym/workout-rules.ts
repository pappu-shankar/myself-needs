import { DomainError } from "@/modules/core/errors";
import { parseIsoDate } from "@/lib/dates";
import { SET_KINDS } from "../../gym-types";
import {
  findEntry,
  findSet,
  findWorkout,
  type GymWorkoutEntry,
  type NewGymWorkoutSet,
} from "../../db/queries/gym/workouts";
import type { SetValues, Workout, WorkoutSet } from "./workout-types";

/** Input checks and row lookups shared by every workout edit; each throws a DomainError a person can act on. */

export const LOCAL_DATE_TIME = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/;

export function requireDate(date: string, label = "Date"): void {
  try {
    parseIsoDate(date);
  } catch {
    throw new DomainError(`${label} must be a valid calendar date.`);
  }
}

export function requireDateTime(value: string, label: string): void {
  const match = LOCAL_DATE_TIME.exec(value);
  if (!match) throw new DomainError(`${label} must be a date and time like 2026-10-04T18:30:00.`);
  requireDate(match[1], label);
}

export function requireName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) throw new DomainError("Workout name is required.");
  if (trimmed.length > 200) throw new DomainError("Workout name must be at most 200 characters.");
  return trimmed;
}

export function cleanNotes(notes: string | null | undefined): string | null {
  const trimmed = notes?.trim();
  if (trimmed && trimmed.length > 2000) {
    throw new DomainError("Notes must be at most 2000 characters.");
  }
  return trimmed ? trimmed : null;
}

export function requireRange(
  value: number | null | undefined,
  label: string,
  min: number,
  max: number,
  integer = false,
): void {
  if (value == null) return;
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new DomainError(
      max !== Infinity
        ? `${label} must be between ${min} and ${max}.`
        : min === 0
          ? `${label} can't be negative.`
          : `${label} must be at least ${min}.`,
    );
  }
  if (integer && !Number.isInteger(value)) {
    throw new DomainError(`${label} must be a whole number.`);
  }
}

export function requireSessionRpe(sessionRpe: number | null | undefined): void {
  requireRange(sessionRpe, "Session RPE", 1, 10);
}

export function validateSetValues(values: SetValues): void {
  if (values.kind !== undefined && !SET_KINDS.includes(values.kind)) {
    throw new DomainError("Unknown set type.");
  }
  requireRange(values.weightKg, "Weight", 0, Infinity);
  requireRange(values.reps, "Reps", 0, 1000, true);
  requireRange(values.durationSec, "Duration", 0, Infinity, true);
  requireRange(values.distanceKm, "Distance", 0, Infinity);
  requireRange(values.rir, "RIR", 0, 10);
  requireRange(values.rpe, "RPE", 1, 10);
}

/** Only the keys actually given, so `undefined` never overwrites a column. */
export function setPatch(values: SetValues): Partial<NewGymWorkoutSet> {
  const patch: Partial<NewGymWorkoutSet> = {};
  for (const key of [
    "kind",
    "weightKg",
    "reps",
    "durationSec",
    "distanceKm",
    "rir",
    "rpe",
  ] as const) {
    if (values[key] !== undefined) Object.assign(patch, { [key]: values[key] });
  }
  return patch;
}

export function requireWorkout(id: number): Workout {
  const workout = findWorkout(id);
  if (!workout) throw new DomainError("That workout no longer exists.");
  return workout;
}

export function requireEntry(id: number): GymWorkoutEntry {
  const entry = findEntry(id);
  if (!entry) throw new DomainError("That exercise is no longer in the workout.");
  return entry;
}

export function requireSet(id: number): WorkoutSet {
  const set = findSet(id);
  if (!set) throw new DomainError("That set no longer exists.");
  return set;
}
