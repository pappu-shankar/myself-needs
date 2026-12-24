import { addDays, todayIso } from "@/lib/dates";
import type { PersonalRecord, WorkoutRecord } from "../../engine/types";
import {
  activityHeatmap,
  longestStreakWeeks,
  streakWeeks,
  weekStartOf,
} from "../../engine/calendar";
import { effortHistogram, effortSummary, weeklyEffort } from "../../engine/effort";
import {
  balance,
  hardSetsByMuscle,
  landmarksWith,
  muscleVolumes,
  weeklyTonnage,
} from "../../engine/volume";
import { newRecords } from "../../engine/records";
import { trainingTotals } from "../../db/queries/gym/analytics";
import { getGymSettings } from "./settings";
import { getRecentSessionsByExercise, getWorkoutRecords } from "./history";
import { listWorkoutDates } from "./workouts";
import { getLandmarkOverrides } from "./landmarks";
import { loadContext, getMuscleMap } from "./analytics-core";

/** The stats page and recent personal records. */

const STREAK_LOOKBACK_DAYS = 730;

export const STATS_RANGES = ["week", "month", "quarter", "year", "all"] as const;
export type StatsRange = (typeof STATS_RANGES)[number];
const RANGE_DAYS: Record<Exclude<StatsRange, "all">, number> = {
  week: 7,
  month: 30,
  quarter: 90,
  year: 365,
};

export function rangeStart(range: StatsRange, today: string): string | null {
  return range === "all" ? null : addDays(today, -(RANGE_DAYS[range] - 1));
}

export function getGymStats(range: StatsRange = "month", today: string = todayIso()) {
  const from = rangeStart(range, today);
  const yearStart = addDays(weekStartOf(today), -7 * 52);
  // One read covers the heatmap year, trends, effort and the load window.
  const recordsFrom = from && from < yearStart ? from : yearStart;
  const records = getWorkoutRecords({ from: recordsFrom, to: today });
  const inRange = records.filter((r) => !from || r.date >= from);
  const dates = listWorkoutDates(addDays(today, -STREAK_LOOKBACK_DAYS), today);
  const landmarks = landmarksWith(getLandmarkOverrides());
  const weekSets = hardSetsByMuscle(records, addDays(today, -6), today);
  const monthSets = hardSetsByMuscle(records, addDays(today, -27), today);
  const sets = inRange.flatMap((r) => r.entries.flatMap((e) => e.sets));
  const recentWeeks = records.filter((r) => r.date >= addDays(weekStartOf(today), -7 * 25));

  return {
    range,
    from,
    to: today,
    totals: trainingTotals(from, today),
    heatmap: activityHeatmap(records, today),
    streak: { current: streakWeeks(dates, today), longest: longestStreakWeeks(dates) },
    muscles: getMuscleMap(from, today),
    hardMuscles: getMuscleMap(from, today, { hardOnly: true }),
    volume: muscleVolumes(weekSets, landmarks),
    balance: balance(monthSets),
    weeklyTonnage: weeklyTonnage(recentWeeks),
    effort: {
      summary: effortSummary(sets),
      histogram: effortHistogram(sets),
      weekly: weeklyEffort(recentWeeks),
    },
    load: loadContext(records, today),
  };
}
export type GymStats = ReturnType<typeof getGymStats>;

export interface RecentRecord extends PersonalRecord {
  exerciseName: string;
}

/**
 * PRs set in the last `days` days. Each session is compared only with the
 * sessions before it; an exercise's very first session isn't a "record".
 */
export function getRecentRecords(
  today: string = todayIso(),
  days = 7,
  records?: WorkoutRecord[],
): RecentRecord[] {
  const from = addDays(today, -(days - 1));
  const window = (records ?? getWorkoutRecords({ from, to: today })).filter((r) => r.date >= from);
  const exercises = new Map<
    number,
    { name: string; mode: WorkoutRecord["entries"][number]["mode"]; isBodyweight: boolean }
  >();
  for (const w of window) {
    for (const e of w.entries) {
      if (!exercises.has(e.exerciseId)) {
        exercises.set(e.exerciseId, {
          name: e.exerciseName,
          mode: e.mode,
          isBodyweight: e.isBodyweight,
        });
      }
    }
  }
  if (exercises.size === 0) return [];
  const { e1rmFormula, weightUnit } = getGymSettings();
  const histories = getRecentSessionsByExercise([...exercises.keys()], 200);
  const out: RecentRecord[] = [];
  for (const [exerciseId, info] of exercises) {
    const sessions = histories.get(exerciseId) ?? [];
    sessions.forEach((session, i) => {
      if (session.date < from || i === 0) return;
      const found = newRecords(exerciseId, sessions.slice(0, i), session, {
        formula: e1rmFormula,
        mode: info.mode,
        isBodyweight: info.isBodyweight,
        weightUnit,
      });
      for (const record of found) out.push({ ...record, exerciseName: info.name });
    });
  }
  return out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}
