import type { GymSettings, WorkoutDetail, WorkoutDetailEntry, WorkoutSet } from "@/modules/health";
import type { ExerciseSession, PersonalRecord, SetRecord } from "@/modules/health/contracts";
import { newRecords } from "@/modules/health/contracts";

export function toRecord(set: WorkoutSet): SetRecord {
  return {
    kind: set.kind,
    weightKg: set.weightKg,
    reps: set.reps,
    durationSec: set.durationSec,
    distanceKm: set.distanceKm,
    rir: set.rir,
    rpe: set.rpe,
    completed: set.completed,
  };
}

/**
 * Live PRs per exercise id: today's sets (all entries of that exercise) against
 * everything logged before. An exercise with no history has nothing to beat.
 */
export function liveRecords(
  entries: readonly WorkoutDetailEntry[],
  histories: Record<number, ExerciseSession[]>,
  workout: Pick<WorkoutDetail, "id" | "date">,
  settings: Pick<GymSettings, "e1rmFormula" | "weightUnit">,
): Map<number, PersonalRecord[]> {
  const recordsByExercise = new Map<number, PersonalRecord[]>();
  for (const entry of entries) {
    if (recordsByExercise.has(entry.exerciseId)) continue;
    const history = histories[entry.exerciseId] ?? [];
    if (history.length === 0) {
      recordsByExercise.set(entry.exerciseId, []);
      continue;
    }
    const same = entries.filter((e) => e.exerciseId === entry.exerciseId);
    const session: ExerciseSession = {
      workoutId: workout.id,
      date: workout.date,
      target: entry.target,
      sets: same.flatMap((e) => e.sets.map(toRecord)),
    };
    recordsByExercise.set(
      entry.exerciseId,
      newRecords(entry.exerciseId, history, session, {
        formula: settings.e1rmFormula,
        mode: entry.mode,
        isBodyweight: entry.isBodyweight,
        weightUnit: settings.weightUnit,
      }),
    );
  }
  return recordsByExercise;
}
