import type { ImportSource } from "../../gym-types";
import { addSecondsLocal } from "../../importers/shared";
import type { ImportedWeighIn, ImportedWorkout } from "../../importers/types";
import {
  findExistingImportRefs,
  inTransaction,
  insertWorkoutTree,
  listWeightEntries,
  type ImportExerciseRow,
  type WorkoutTree,
} from "../../db/queries/gym/import";
import { createMetric } from "../metrics";
import { ExerciseIndex, inferMode, lower, setValuesOf } from "./import-shared";

/** Workout history and body weight from other apps (import.ts describes the whole flow). */

export interface ImportWorkoutsResult {
  created: number;
  /** Already imported (same `ref`), left untouched. */
  skipped: number;
  exercisesCreated: number;
  /** Distinct source names mapped to an existing exercise. */
  matched: Array<{ from: string; to: string }>;
  /** Names with no confident match — each became a custom exercise. */
  unmatched: string[];
}

export interface ImportWeighInsResult {
  created: number;
  skipped: number;
}

const WEIGH_IN_TOLERANCE_KG = 0.05;

export function importWorkouts(
  workouts: readonly ImportedWorkout[],
  source: ImportSource,
): ImportWorkoutsResult {
  const existing = findExistingImportRefs(workouts.map((w) => w.ref));
  return inTransaction(() => {
    const index = new ExerciseIndex();
    const seen = new Set(existing);
    const matched = new Map<string, string>();
    const unmatched = new Set<string>();
    const resolved = new Map<string, ImportExerciseRow>();
    let created = 0;
    let skipped = 0;

    for (const workout of workouts) {
      if (seen.has(workout.ref)) {
        skipped++;
        continue;
      }
      seen.add(workout.ref);

      const setCount = workout.exercises.reduce((n, e) => n + e.sets.length, 0);
      const tree: WorkoutTree = {
        workout: {
          date: workout.date,
          startedAt: workout.startedAt,
          // No end time in the file: a minute per set is a fair stand-in.
          finishedAt:
            workout.finishedAt ?? addSecondsLocal(workout.startedAt, Math.max(1, setCount) * 60),
          name: workout.name.trim() || "Imported workout",
          notes: workout.notes,
          source: "import",
          importSource: source,
          importRef: workout.ref,
        },
        entries: [],
      };

      workout.exercises.forEach((exercise, position) => {
        const cacheKey = lower(exercise.name);
        let row = resolved.get(cacheKey);
        if (!row) {
          const result = index.resolveForeignName(exercise.name, exercise.sets);
          row = result.row;
          resolved.set(cacheKey, row);
          if (result.matched) matched.set(exercise.name.trim(), row.name);
          else unmatched.add(exercise.name.trim());
        }
        const mode = inferMode(exercise.sets);
        tree.entries.push({
          entry: {
            exerciseId: row.id,
            position,
            mode,
            isBodyweight: row.isBodyweight,
            notes: exercise.notes,
          },
          sets: exercise.sets.map((s, i) => ({
            position: i,
            ...setValuesOf(s),
            completed: true,
            completedAt: workout.startedAt,
          })),
        });
      });

      insertWorkoutTree(tree);
      created++;
    }

    return {
      created,
      skipped,
      exercisesCreated: index.created,
      matched: [...matched].map(([from, to]) => ({ from, to })),
      unmatched: [...unmatched],
    };
  });
}

/** Adds body weights as `health_metrics` rows, skipping a date that already has ~the same weight. */
export function importWeighIns(weighIns: readonly ImportedWeighIn[]): ImportWeighInsResult {
  const byDate = new Map<string, number[]>();
  for (const e of listWeightEntries()) {
    const list = byDate.get(e.date) ?? [];
    list.push(e.value);
    byDate.set(e.date, list);
  }
  return inTransaction(() => {
    let created = 0;
    let skipped = 0;
    for (const w of weighIns) {
      const values = byDate.get(w.date) ?? [];
      if (values.some((v) => Math.abs(v - w.weightKg) <= WEIGH_IN_TOLERANCE_KG)) {
        skipped++;
        continue;
      }
      createMetric({
        type: "weight",
        date: w.date,
        label: "Weight",
        value: w.weightKg,
        unit: "kg",
      });
      values.push(w.weightKg);
      byDate.set(w.date, values);
      created++;
    }
    return { created, skipped };
  });
}
