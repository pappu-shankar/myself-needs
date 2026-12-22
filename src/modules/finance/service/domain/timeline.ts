import type { TimelineItem } from "@/types/timeline";
import { todayIso } from "@/lib/dates";
import { listGoals } from "../../db/queries/domain/goals";
import { listInsurancePolicies } from "../../db/queries/domain/insurance";
import { getDueWorklist } from "./recurring";

function inRange(date: string | null, from: string, to: string): date is string {
  return date !== null && date >= from && date <= to;
}

/** `due` once the day has come (or gone) without the thing being settled. */
function statusFor(date: string, today: string): TimelineItem["status"] {
  return date <= today ? "due" : "upcoming";
}

/**
 * Dated finance items between `from` and `to` (inclusive local dates):
 * unsettled recurring periods, insurance renewals and goal target dates.
 * Recurring periods that are already logged are not shown — the schedule maths
 * and the "already settled" test both live in `getDueWorklist`, which is asked
 * for everything up to `to` rather than duplicated here. Paused and archived
 * rules and archived policies and goals are excluded by the queries behind it.
 */
export function getTimelineItems(from: string, to: string): TimelineItem[] {
  if (to < from) return [];
  const today = todayIso();
  const items: TimelineItem[] = [];

  for (const due of getDueWorklist(to)) {
    if (!inRange(due.periodStart, from, to)) continue;
    items.push({
      id: `${due.ruleId}:${due.periodStart}`,
      date: due.periodStart,
      module: "finance",
      kind: "recurring-due",
      title: due.label,
      subtitle: due.type === "income" ? "Expected income" : "Recurring payment",
      href: "/finance/recurring",
      status: statusFor(due.periodStart, today),
    });
  }

  for (const policy of listInsurancePolicies()) {
    if (!inRange(policy.renewalDate, from, to)) continue;
    items.push({
      id: String(policy.id),
      date: policy.renewalDate,
      module: "finance",
      kind: "renewal",
      title: `${policy.name} renewal`,
      subtitle: policy.provider,
      href: "/finance/insurance",
      status: statusFor(policy.renewalDate, today),
    });
  }

  for (const goal of listGoals()) {
    if (!inRange(goal.targetDate, from, to)) continue;
    items.push({
      id: String(goal.id),
      date: goal.targetDate,
      module: "finance",
      kind: "goal-target",
      title: `${goal.name} target date`,
      href: "/finance/goals",
      status: statusFor(goal.targetDate, today),
    });
  }

  return items.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}
