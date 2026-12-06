import type { TimelineItem } from "@/types/timeline";
import { todayIso } from "@/lib/dates";
import { listGoals } from "../db/queries/goals";

/**
 * Plans goals with a target date between `from` and `to` (inclusive). A goal
 * mirrored by a finance goal is left to finance, which reports it itself, so
 * the same date is never listed twice.
 */
export function getTimelineItems(from: string, to: string): TimelineItem[] {
  if (to < from) return [];
  const today = todayIso();
  return listGoals(1000)
    .filter(
      (goal) =>
        goal.financeGoalId === null &&
        goal.targetDate !== null &&
        goal.targetDate >= from &&
        goal.targetDate <= to,
    )
    .map((goal): TimelineItem => {
      const date = goal.targetDate!;
      const done = (goal.progressPercent ?? 0) >= 100;
      return {
        id: String(goal.id),
        date,
        module: "plans",
        kind: "goal-target",
        title: `${goal.name} target date`,
        href: "/plans",
        status: done ? "done" : date <= today ? "due" : "upcoming",
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}
