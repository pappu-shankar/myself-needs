import type { ExerciseMode, ProgressionPolicy, SetKind } from "../../gym-types";
import type { EntryTarget, PrescriptionKind } from "../../engine/types";
import type { GymWorkout, GymWorkoutSet, WorkoutSummaryRow } from "../../db/queries/gym/workouts";

/** The shapes a workout is read and edited in (workouts.ts describes the session model). */

export type Workout = GymWorkout;
export type WorkoutSet = GymWorkoutSet;
export type WorkoutListRow = WorkoutSummaryRow;

export interface WorkoutDetailExercise {
  id: number;
  name: string;
  bodyPart: string;
  equipment: string;
  target: string;
  secondaryMuscles: string[];
  isBodyweight: boolean;
  isUnilateral: boolean;
  notes: string | null;
}

export interface WorkoutDetailEntry {
  id: number;
  exerciseId: number;
  routineExerciseId: number | null;
  position: number;
  mode: ExerciseMode;
  supersetGroup: number | null;
  perSide: boolean;
  isBodyweight: boolean;
  /** What the session prescribed; null for entries added ad hoc or imported. */
  target: EntryTarget | null;
  restSec: number | null;
  progressionPolicy: ProgressionPolicy | null;
  prescriptionKind: PrescriptionKind | null;
  prescriptionReason: string | null;
  notes: string | null;
  exercise: WorkoutDetailExercise;
  /** Position order. */
  sets: WorkoutSet[];
}

export interface WorkoutDetail extends Workout {
  /** Position order. */
  entries: WorkoutDetailEntry[];
}

/** What a set holds; `null` clears a value, `undefined` leaves it alone. */
export interface SetValues {
  kind?: SetKind;
  weightKg?: number | null;
  reps?: number | null;
  durationSec?: number | null;
  distanceKm?: number | null;
  rir?: number | null;
  rpe?: number | null;
}
