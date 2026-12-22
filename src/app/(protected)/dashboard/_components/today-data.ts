import { getDueWorklist, getInsurancePolicies } from "@/modules/finance";
import type { getGymDashboardSummary } from "@/modules/health";
import { addDays, daysBetween } from "@/lib/dates";
import { fmt } from "../../finance/_components/overview-format";

export interface TodayItem {
  key: string;
  title: string;
  detail: string;
  href: string;
  action: string;
}

const LOOKAHEAD_DAYS = 30;

/** What is already due, and what falls due in the next month. */
export function todayLists(today: string, gym: ReturnType<typeof getGymDashboardSummary>) {
  const due = getDueWorklist(today);
  const dueKeys = new Set(due.map((item) => `${item.ruleId}:${item.periodStart}`));
  const money = (minor: number, currency: string) => fmt(minor, currency);

  const needs: TodayItem[] = due.slice(0, 5).map((item) => ({
    key: `due:${item.ruleId}:${item.periodStart}`,
    title: `${item.label} not logged`,
    detail: `${item.periodStart} · ${money(item.suggestedAmountMinor, item.currency)}`,
    href: "/finance/recurring",
    action: "Review",
  }));
  const workout = gym.activeWorkoutName ?? (gym.trainedToday ? null : gym.todayRoutineName);
  if (workout) {
    needs.push({
      key: "workout",
      title: gym.activeWorkoutName ? `${workout} in progress` : `${workout} planned today`,
      detail: "Training",
      href: "/health/gym/workout",
      action: gym.activeWorkoutName ? "Resume" : "Start",
    });
  }

  const coming = getDueWorklist(addDays(today, LOOKAHEAD_DAYS))
    .filter((item) => !dueKeys.has(`${item.ruleId}:${item.periodStart}`))
    .map((item) => ({
      key: `next:${item.ruleId}:${item.periodStart}`,
      title: item.label,
      date: item.periodStart,
      amount: money(item.suggestedAmountMinor, item.currency),
    }));
  for (const policy of getInsurancePolicies()) {
    const days = policy.renewalDate ? daysBetween(today, policy.renewalDate) : -1;
    if (!policy.renewalDate || days < 0 || days > LOOKAHEAD_DAYS * 2) continue;
    coming.push({
      key: `policy:${policy.id}`,
      title: `${policy.name} renews`,
      date: policy.renewalDate,
      amount: money(policy.premiumAmountMinor, policy.currency),
    });
  }
  coming.sort((a, b) => a.date.localeCompare(b.date));

  return { needs, moreDue: Math.max(0, due.length - 5), coming: coming.slice(0, 5) };
}
