import type { TimelineItem } from "@/types/timeline";
import { addDays, todayIso } from "@/lib/dates";
import { listCheckinsBetween } from "../../db/queries/gym/readiness";
import { listWorkoutSummaries } from "../../db/queries/gym/workouts";
import { getWeekPlan, startOfTrainingWeek } from "./schedule";

/** A month grid spans at most six weeks; this just bounds a runaway range. */
const MAX_WEEKS = 20;

/**
 * Dated health items between `from` and `to` (inclusive): finished workouts
 * and readiness check-ins (done), and the weekly plan's workouts from today on
 * (due today, upcoming after). A planned day that already has a finished
 * workout shows only the workout, and past planned days nobody trained on are
 * not shown. Rest days and archived routines plan nothing.
 */
export function getTimelineItems(from: string, to: string): TimelineItem[] {
  if (to < from) return [];
  const today = todayIso();
  const items: TimelineItem[] = [];

  const finished = listWorkoutSummaries({ from, to }, 1000, 0);
  const trained = new Set<string>();
  for (const workout of finished) {
    trained.add(workout.date);
    items.push({
      id: String(workout.id),
      date: workout.date,
      module: "health",
      kind: "workout",
      title: workout.name,
      subtitle: `${workout.setsCompleted} sets`,
      href: `/health/gym/history/${workout.id}`,
      status: "done",
    });
  }

  for (const checkin of listCheckinsBetween(from, to)) {
    items.push({
      id: checkin.date,
      date: checkin.date,
      module: "health",
      kind: "check-in",
      title: "Readiness check-in",
      href: "/health/gym",
      status: "done",
    });
  }

  const planFrom = from > today ? from : today;
  if (planFrom <= to) {
    let monday = startOfTrainingWeek(planFrom);
    for (let week = 0; week < MAX_WEEKS && monday <= to; week++) {
      for (const day of getWeekPlan(monday)) {
        if (day.date < planFrom || day.date > to) continue;
        if (day.routineId === null || trained.has(day.date)) continue;
        items.push({
          id: `${day.date}:${day.routineId}`,
          date: day.date,
          module: "health",
          kind: "planned-workout",
          title: day.routineName ?? "Workout",
          subtitle: day.note ?? "Planned",
          href: "/health/gym/plan",
          status: day.date === today ? "due" : "upcoming",
        });
      }
      monday = addDays(monday, 7);
    }
  }

  return items.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}
