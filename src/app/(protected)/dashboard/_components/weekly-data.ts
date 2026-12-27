import { getExpenseTotalsByWindow, getGoalContributions } from "@/modules/finance";
import { getTodaysMedications as getHealthDoses, listWorkouts } from "@/modules/health";
import { getTodaysMedications as getMentalDoses } from "@/modules/mental";
import { buildWeeklySummary, lastSevenDates, tallyDoses, weekWindows } from "./weekly-summary";

/** Gathers each module's figures for the seven-day digest. */
export function weeklySummary(today: string) {
  const windows = weekWindows(today);
  const [current, previous] = windows;
  const spend = getExpenseTotalsByWindow(windows);
  const contributions = getGoalContributions(current);
  const workoutsIn = (range: { from: string; to: string }) =>
    listWorkouts({ ...range, limit: 1 }).total;

  return buildWeeklySummary({
    currency: spend.baseCurrency,
    spendMinor: spend.totalsMinor,
    hasEarlierSpend: spend.hasEarlierSpend,
    workouts: { current: workoutsIn(current), previous: workoutsIn(previous) },
    doses: tallyDoses(
      lastSevenDates(today).map((date) => [...getHealthDoses(date), ...getMentalDoses(date)]),
    ),
    contributions,
  });
}
