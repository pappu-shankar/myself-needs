import { addDays, todayIso } from "@/lib/dates";
import type { MeasurementSite } from "../../gym-types";
import type { ExerciseSession, StrengthStandard } from "../../engine/types";
import { bodyComposition, goalProgress, weightTrend } from "../../engine/body-composition";
import {
  dotsScore,
  LIFT_CATALOG_KEYS,
  LIFTS,
  strengthStandard,
  type Lift,
} from "../../engine/strength";
import { bestE1rm } from "../../engine/e1rm";
import { listExercisesByCatalogKeys } from "../../db/queries/gym/analytics";
import { getGymSettings } from "./settings";
import { ensureExerciseCatalog } from "./catalog";
import { getRecentSessionsByExercise } from "./history";
import { getBodyweightOn, getBodyweightSeries, getLatestBodyweight } from "./vitals";
import { getMeasurementSeriesForSites, latestMeasurements } from "./measurements";

/** The body page: weight trend, measurements, composition and strength standards. */

const COMPOSITION_SITES = ["neck", "waist", "hips", "body_fat_pct"] as const;
/** Best e1RM within this window counts toward strength standards — older bests may not hold anymore. */
const STRENGTH_WINDOW_DAYS = 180;

function bestLiftE1rm(
  lift: Lift,
  sessions: ReadonlyMap<number, ExerciseSession[]>,
  ids: readonly number[],
  formula: ReturnType<typeof getGymSettings>["e1rmFormula"],
  from: string,
  bodyweightOn: (date: string) => number | null,
): number | null {
  let best: number | null = null;
  for (const id of ids) {
    for (const session of sessions.get(id) ?? []) {
      if (session.date < from) continue;
      // Pull-up standards include bodyweight: a bodyweight rep at 80 kg is an 80 kg rep.
      const bodyweight = lift === "pullup" ? bodyweightOn(session.date) : null;
      const sets =
        bodyweight === null
          ? session.sets
          : session.sets.map((s) => ({ ...s, weightKg: bodyweight + (s.weightKg ?? 0) }));
      const estimate = bestE1rm(sets, formula);
      if (estimate && (best === null || estimate.e1rmKg > best)) best = estimate.e1rmKg;
    }
  }
  return best;
}

export function getBodyOverview(today: string = todayIso()) {
  const settings = getGymSettings();
  const weights = getBodyweightSeries(addDays(today, -730));
  const latest = getLatestBodyweight();
  const points = weights.map((p) => ({ date: p.date, value: p.weightKg }));
  const trend = weightTrend(points, 28, today);
  const startWindow = weights.filter((p) => p.date >= addDays(today, -90));
  const start = startWindow[0]?.weightKg ?? null;

  const latestSites = latestMeasurements();
  const measured: Partial<Record<(typeof COMPOSITION_SITES)[number], number>> = {};
  for (const site of COMPOSITION_SITES) {
    const value = latestSites[site]?.value;
    if (value !== undefined) measured[site] = value;
  }
  const composition = bodyComposition({
    sex: settings.sex,
    heightCm: settings.heightCm,
    weightKg: latest?.weightKg ?? null,
    measured,
  });
  const measurementSeries = getMeasurementSeriesForSites(
    Object.keys(latestSites) as MeasurementSite[],
  );

  // Strength standards from the canonical lifts' best recent e1RM.
  ensureExerciseCatalog();
  const allKeys = LIFTS.flatMap((lift) => LIFT_CATALOG_KEYS[lift]);
  const byKey = new Map(listExercisesByCatalogKeys(allKeys).map((e) => [e.catalogKey, e.id]));
  const idsByLift = new Map(
    LIFTS.map((lift) => [
      lift,
      LIFT_CATALOG_KEYS[lift]
        .map((k) => byKey.get(k))
        .filter((id): id is number => id !== undefined),
    ]),
  );
  const sessions = getRecentSessionsByExercise([...idsByLift.values()].flat(), 60);
  const from = addDays(today, -STRENGTH_WINDOW_DAYS);
  const bodyweight = latest?.weightKg ?? null;
  // The weight that applied on a session's date, looked up in memory: the series
  // above, else the last weigh-in before it started.
  const earlier = getBodyweightOn(addDays(today, -730));
  const bodyweightOn = (date: string) =>
    (weights.findLast((p) => p.date <= date) ?? earlier)?.weightKg ?? null;
  const e1rms = new Map(
    LIFTS.map((lift) => [
      lift,
      bestLiftE1rm(
        lift,
        sessions,
        idsByLift.get(lift) ?? [],
        settings.e1rmFormula,
        from,
        bodyweightOn,
      ),
    ]),
  );
  const standards: StrengthStandard[] | null = settings.sex
    ? LIFTS.map((lift) =>
        strengthStandard(lift, e1rms.get(lift) ?? null, bodyweight, settings.sex!),
      )
    : null;
  const squat = e1rms.get("squat");
  const bench = e1rms.get("bench");
  const deadlift = e1rms.get("deadlift");
  const total =
    squat && bench && deadlift ? Math.round((squat + bench + deadlift) * 10) / 10 : null;

  return {
    settings,
    weight: {
      latest,
      series: weights,
      goalKg: settings.goalWeightKg,
      trend,
      progress: goalProgress(start, latest?.weightKg ?? null, settings.goalWeightKg),
      startKg: start,
    },
    measurements: { latest: latestSites, series: measurementSeries },
    composition,
    strength: {
      standards,
      e1rms: Object.fromEntries(e1rms) as Record<Lift, number | null>,
      total,
      dots: total && bodyweight && settings.sex ? dotsScore(total, bodyweight, settings.sex) : null,
    },
  };
}
export type BodyOverview = ReturnType<typeof getBodyOverview>;
