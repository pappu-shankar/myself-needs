import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { getBudgetsForMonth, getIncomeExpenseReport, getFinanceOverview } from "@/modules/finance";
import { getGymDashboardSummary, getLatestMetricSummary } from "@/modules/health";
import { getActiveMedicationsCount } from "@/modules/mental";
import { getActiveGoalsCount, getGoals } from "@/modules/plans";
import Link from "next/link";
import { fmt } from "../finance/_components/overview-format";
import { NetWorthCard } from "../finance/_components/net-worth-card";
import { SpendCard } from "../finance/_components/spend-card";
import { ComingUp, GoalsCard, NeedsYou, WeeklySummaryCard } from "./_components/today-cards";
import { weeklySummary } from "./_components/weekly-data";
import { todayLists } from "./_components/today-data";
import { parseIsoDate, todayIso } from "@/lib/dates";
import { StatTile } from "@/components/ui/stat-tile";
import { DashboardPage as DashboardLayout } from "@/components/patterns/page-templates";

export const metadata: Metadata = {
  title: "Today — Personal Life OS",
};

const LONG_DATE = new Intl.DateTimeFormat("en-IN", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

export default async function DashboardPage() {
  await requireUser();
  const latestMetric = getLatestMetricSummary();
  const today = todayIso();
  const activeMedicationsCount = getActiveMedicationsCount(today);
  const activeGoalsCount = getActiveGoalsCount();
  const gym = getGymDashboardSummary(today);
  const overview = getFinanceOverview();
  // Each budget is counted in its own currency, so only the base-currency ones can be added up.
  const budgets = getBudgetsForMonth().filter((b) => b.currency === overview.baseCurrency);
  // A spend figure that could not be fully converted would make the sum look better than it is.
  const budgetsKnown = budgets.length > 0 && budgets.every((b) => b.spend.complete);
  const budgetLeftMinor = budgets.reduce(
    (sum, budget) => sum + budget.monthlyLimitMinor - budget.spend.baseMinor,
    0,
  );
  const { needs, moreDue, coming } = todayLists(today, gym);

  return (
    <DashboardLayout
      title="Today"
      description={LONG_DATE.format(parseIsoDate(today))}
      stats={
        <>
          <StatTile
            label="Budget left"
            value={budgetsKnown ? fmt(budgetLeftMinor, overview.baseCurrency) : "—"}
            hint={
              budgets.length === 0
                ? "No budgets yet"
                : budgetsKnown
                  ? "This month"
                  : "Some spending could not be converted"
            }
          />
          <StatTile
            label="Latest health metric"
            value={
              latestMetric ? (
                <span className="text-base font-normal">
                  {latestMetric.label}: {latestMetric.value ?? "—"}
                </span>
              ) : (
                <span className="text-sm font-normal text-muted-foreground">No entries yet</span>
              )
            }
            hint={latestMetric?.date}
          />
          <StatTile
            label="Training this week"
            value={
              <>
                {gym.sessionsThisWeek}
                <span className="text-base font-normal text-muted-foreground">
                  {" "}
                  / {gym.weeklyGoal}
                </span>
              </>
            }
            hint={
              gym.activeWorkoutName ? (
                <Link href="/health/gym/workout" className="text-primary hover:underline">
                  {gym.activeWorkoutName} in progress
                </Link>
              ) : gym.trainedToday ? (
                "Trained today"
              ) : gym.todayRoutineName ? (
                <Link href="/health/gym/workout" className="text-primary hover:underline">
                  Today: {gym.todayRoutineName}
                </Link>
              ) : (
                "Nothing planned today"
              )
            }
          />
          <StatTile label="Mental health medications" value={activeMedicationsCount} />
          <StatTile label="Active goals" value={activeGoalsCount} />
        </>
      }
    >
      <div className="flex flex-col gap-6">
        <NeedsYou items={needs} more={moreDue} />
        <WeeklySummaryCard lines={weeklySummary(today)} />
        <NetWorthCard valueMinor={overview.tree.totalValueMinor} currency={overview.baseCurrency} />
        <GoalsCard goals={getGoals()} />
      </div>
      <div className="flex flex-col gap-6">
        <ComingUp items={coming} />
        <SpendCard report={getIncomeExpenseReport({ months: 1 })} />
      </div>
    </DashboardLayout>
  );
}
