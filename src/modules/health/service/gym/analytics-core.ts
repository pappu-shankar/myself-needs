import { addDays, todayIso } from "@/lib/dates";
import type { Muscle } from "../../gym-types";
import type { ReadinessResult, SetRecord, WorkoutRecord } from "../../engine/types";
import { acwr, acwrZone, dailyLoads, type Acwr, type AcwrZone } from "../../engine/load";
import { readinessScore } from "../../engine/readiness";
import {
  muscleLevels,
  muscleLoad,
  musclesOf,
  rankMuscles,
  type MuscleLevel,
} from "../../engine/muscles";
import { countWorkSetsByExercise } from "../../db/queries/gym/analytics";
import { getGymSettings } from "./settings";
import { getWorkoutRecords } from "./history";
import type { WorkoutDetail } from "./workouts";
import { getSleepHoursOn } from "./vitals";
import { getReadinessCheckin, type ReadinessCheckin } from "./readiness";

/** Shared analytics pieces: engine records, training load, readiness and the muscle map. */

/** ACWR needs 28 days of chronic history before the window it reports on. */
const LOAD_SERIES_DAYS = 42;

export function setRecordOf(set: {
  kind: SetRecord["kind"];
  weightKg: number | null;
  reps: number | null;
  durationSec: number | null;
  distanceKm: number | null;
  rir: number | null;
  rpe: number | null;
  completed: boolean;
}): SetRecord {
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

/** A live/finished workout in the engine's analytics shape. */
export function workoutRecordOf(workout: WorkoutDetail): WorkoutRecord {
  return {
    id: workout.id,
    date: workout.date,
    startedAt: workout.startedAt,
    finishedAt: workout.finishedAt,
    sessionRpe: workout.sessionRpe,
    entries: workout.entries.map((entry) => ({
      exerciseId: entry.exerciseId,
      exerciseName: entry.exercise.name,
      mode: entry.mode,
      isBodyweight: entry.isBodyweight,
      muscles: musclesOf(entry.exercise),
      sets: entry.sets.map(setRecordOf),
    })),
  };
}

export interface LoadContext {
  /** Daily session-RPE load for the last LOAD_SERIES_DAYS days, with that day's ACWR. */
  series: Array<{ date: string; load: number; ratio: number | null }>;
  today: Acwr;
  zone: AcwrZone | null;
}

/** Training load and acute:chronic ratio, from records that reach 28 days before the series. */
export function loadContext(records: readonly WorkoutRecord[], today: string): LoadContext {
  const seriesFrom = addDays(today, -(LOAD_SERIES_DAYS - 1));
  const daily = dailyLoads(records, addDays(seriesFrom, -28), today);
  const series = daily
    .filter((d) => d.date >= seriesFrom)
    .map((d) => ({ date: d.date, load: d.load, ratio: acwr(daily, d.date).ratio }));
  const current = acwr(daily, today);
  return { series, today: current, zone: acwrZone(current.ratio) };
}

function recordsForLoad(today: string): WorkoutRecord[] {
  return getWorkoutRecords({ from: addDays(today, -(LOAD_SERIES_DAYS + 28)), to: today });
}

export interface ReadinessOverview extends ReadinessResult {
  date: string;
  sleepHours: number | null;
  sleepTargetHours: number;
  checkin: ReadinessCheckin | null;
  acwr: number | null;
}

/** Today's readiness: last night's sleep metric + the day's check-in + training load. */
export function getReadiness(
  date: string = todayIso(),
  records?: WorkoutRecord[],
): ReadinessOverview {
  const settings = getGymSettings();
  const sleepHours = getSleepHoursOn(date);
  const checkin = getReadinessCheckin(date);
  const load = loadContext(records ?? recordsForLoad(date), date);
  const result = readinessScore({
    sleepHours,
    sleepTargetHours: settings.sleepTargetHours,
    checkin: checkin
      ? {
          sleepQuality: checkin.sleepQuality,
          energy: checkin.energy,
          soreness: checkin.soreness,
          stress: checkin.stress,
          motivation: checkin.motivation,
        }
      : null,
    acwr: load.today.ratio,
  });
  return {
    ...result,
    date,
    sleepHours,
    sleepTargetHours: settings.sleepTargetHours,
    checkin,
    acwr: load.today.ratio,
  };
}

export interface MuscleMapData {
  load: Partial<Record<Muscle, number>>;
  levels: Record<Muscle, MuscleLevel>;
  worked: Muscle[];
  missed: Muscle[];
}

/**
 * Sets per muscle for a window (null `from` = all time), straight from SQL
 * counts. `hardOnly` counts only sets rated within 3 reps of failure — "where
 * did the hard work go", which can differ from where the sets went. Unrated
 * sets are left out of that view (rather than assumed hard, as the volume
 * landmarks do), or it would just repeat the all-sets map.
 */
export function getMuscleMap(
  from: string | null,
  to: string,
  { hardOnly = false }: { hardOnly?: boolean } = {},
): MuscleMapData {
  const load = muscleLoad(
    countWorkSetsByExercise(from, to, { hardOnly })
      .filter((row) => row.mode !== "cardio")
      .map((row) => ({ muscles: musclesOf(row), sets: row.sets })),
  );
  for (const muscle of Object.keys(load) as Muscle[]) {
    load[muscle] = Math.round((load[muscle] ?? 0) * 10) / 10;
  }
  return { load, levels: muscleLevels(load), ...rankMuscles(load) };
}
