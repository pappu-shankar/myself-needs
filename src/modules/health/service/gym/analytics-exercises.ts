import { addDays, todayIso } from "@/lib/dates";
import type { ExerciseSession, PersonalRecord } from "../../engine/types";
import { effortSummary } from "../../engine/effort";
import { bestE1rm, e1rmSeries, repMaxTable } from "../../engine/e1rm";
import { suggestTrainingMax } from "../../engine/wendler";
import { newRecords, personalRecords } from "../../engine/records";
import { muscleLevels, muscleLoad, musclesOf, rankMuscles } from "../../engine/muscles";
import { tonnageOf } from "../../engine/volume";
import { workoutMinutes } from "../../engine/calendar";
import { getGymSettings } from "./settings";
import { getExercise } from "./exercises";
import { ensureExerciseCatalog } from "./catalog";
import { getExerciseHistory, getExerciseSessions, getRecentSessionsByExercise } from "./history";
import { getWorkout } from "./workouts";
import { listTrainingMaxes } from "./training-maxes";
import { setRecordOf, workoutRecordOf } from "./analytics-core";

/** One exercise in detail, the finish summary of one workout, and training-max suggestions. */

export function getExerciseOverview(
  exerciseId: number,
  { historyLimit = 20, historyOffset = 0, today = todayIso() } = {},
) {
  ensureExerciseCatalog();
  const exercise = getExercise(exerciseId);
  const settings = getGymSettings();
  const sessions = getExerciseSessions(exerciseId, { limit: 300 });
  const lastMode = [...sessions].reverse().find((s) => s.target)?.target?.mode;
  const mode = lastMode ?? exercise.defaultMode;
  const options = {
    formula: settings.e1rmFormula,
    mode,
    isBodyweight: exercise.isBodyweight,
    weightUnit: settings.weightUnit,
  };
  const series = e1rmSeries(sessions, settings.e1rmFormula);
  const recentFrom = addDays(today, -90);
  const recent = series.filter((p) => p.date >= recentFrom);
  const best = (recent.length ? recent : series).reduce<(typeof series)[number] | null>(
    (top, p) => (top === null || p.e1rmKg > top.e1rmKg ? p : top),
    null,
  );
  return {
    exercise,
    muscles: musclesOf(exercise),
    mode,
    sessionCount: sessions.length,
    records: personalRecords(exerciseId, sessions, options),
    e1rmSeries: series,
    bestRecentE1rm: best,
    repMaxes: best ? repMaxTable(best.e1rmKg, settings.e1rmFormula) : [],
    history: getExerciseHistory(exerciseId, { limit: historyLimit, offset: historyOffset }),
    trainingMaxes: listTrainingMaxes(exerciseId, { limit: 10 }),
    formula: settings.e1rmFormula,
  };
}
export type ExerciseOverview = ReturnType<typeof getExerciseOverview>;

export interface WorkoutSummaryEntry {
  entryId: number;
  exerciseId: number;
  exerciseName: string;
  setsCompleted: number;
  /** PRs this session set against everything logged before it. */
  records: PersonalRecord[];
  /** No earlier session of this exercise to compare against. */
  firstTime: boolean;
}

export function getWorkoutSummary(workoutId: number) {
  const workout = getWorkout(workoutId);
  const { e1rmFormula, weightUnit } = getGymSettings();
  const record = workoutRecordOf(workout);
  const histories = getRecentSessionsByExercise(
    workout.entries.map((entry) => entry.exerciseId),
    300,
    { beforeWorkoutId: workout.id },
  );
  const entries: WorkoutSummaryEntry[] = workout.entries.map((entry) => {
    const history = histories.get(entry.exerciseId) ?? [];
    const session: ExerciseSession = {
      workoutId: workout.id,
      date: workout.date,
      target: entry.target,
      sets: entry.sets.map(setRecordOf),
    };
    const completed = entry.sets.filter((s) => s.completed && s.kind !== "warmup").length;
    return {
      entryId: entry.id,
      exerciseId: entry.exerciseId,
      exerciseName: entry.exercise.name,
      setsCompleted: completed,
      records:
        history.length > 0 && completed > 0
          ? newRecords(entry.exerciseId, history, session, {
              formula: e1rmFormula,
              mode: entry.mode,
              isBodyweight: entry.isBodyweight,
              weightUnit,
            })
          : [],
      firstTime: history.length === 0,
    };
  });
  const load = muscleLoad(
    record.entries
      .filter((e) => e.mode !== "cardio")
      .map((e) => ({
        muscles: e.muscles,
        sets: e.sets.filter((s) => s.completed && s.kind !== "warmup").length,
      })),
  );
  const allSets = record.entries.flatMap((e) => e.sets);
  return {
    workout,
    entries,
    recordCount: entries.reduce((n, e) => n + e.records.length, 0),
    tonnageKg: Math.round(tonnageOf(record)),
    setsCompleted: allSets.filter((s) => s.completed && s.kind !== "warmup").length,
    minutes: workoutMinutes(record),
    muscles: { load, levels: muscleLevels(load), ...rankMuscles(load) },
    effort: effortSummary(allSets),
  };
}
export type WorkoutSummary = ReturnType<typeof getWorkoutSummary>;

/** Sessions looked at for a TM suggestion — recent strength, not a peak from years ago. */
const TM_SUGGESTION_SESSIONS = 10;

export type TrainingMaxEstimate = { e1rmKg: number; tmKg: number };

/**
 * 90 % of each lift's best e1RM over its last few sessions (Wendler's TM rule),
 * keyed by exercise id; lifts without history are left out.
 */
export function getTrainingMaxSuggestions(
  exerciseIds: readonly number[],
): Record<number, TrainingMaxEstimate> {
  const { e1rmFormula } = getGymSettings();
  const histories = getRecentSessionsByExercise(exerciseIds, TM_SUGGESTION_SESSIONS);
  const suggestions: Record<number, TrainingMaxEstimate> = {};
  for (const [exerciseId, sessions] of histories) {
    let best = 0;
    for (const session of sessions) {
      best = Math.max(best, bestE1rm(session.sets, e1rmFormula)?.e1rmKg ?? 0);
    }
    if (best > 0) suggestions[exerciseId] = { e1rmKg: best, tmKg: suggestTrainingMax(best, 2.5) };
  }
  return suggestions;
}

export function getTrainingMaxSuggestion(exerciseId: number): TrainingMaxEstimate | null {
  return getTrainingMaxSuggestions([exerciseId])[exerciseId] ?? null;
}
