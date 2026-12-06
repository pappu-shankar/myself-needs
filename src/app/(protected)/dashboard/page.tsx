import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { getNetWorth } from "@/modules/finance";
import { getGymDashboardSummary, getLatestMetricSummary } from "@/modules/health";
import { getActiveMedicationsCount } from "@/modules/mental";
import { getActiveGoalsCount } from "@/modules/plans";
import Link from "next/link";
import { MoneyFigure } from "../finance/_components/money";
import { todayIso } from "@/lib/dates";
import { StatTile } from "@/components/ui/stat-tile";
import { DashboardPage as DashboardLayout } from "@/components/patterns/page-templates";

export const metadata: Metadata = {
  title: "Dashboard — Personal Life OS",
};

export default async function DashboardPage() {
  await requireUser();
  const totalBalance = getNetWorth();
  const latestMetric = getLatestMetricSummary();
  const today = todayIso();
  const activeMedicationsCount = getActiveMedicationsCount(today);
  const activeGoalsCount = getActiveGoalsCount();
  const gym = getGymDashboardSummary(today);

  return (
    <DashboardLayout
      title="Dashboard"
      description="A cross-module overview — finance, health, training, mental, and plans."
      stats={
        // One column on a phone, two on a tablet, three to five on a desktop;
        // the template's own two-column stats grid spans only its own width.
        <div className="col-span-full grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <StatTile label="Total balance" value={<MoneyFigure aggregate={totalBalance} />} />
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
        </div>
      }
    >
      {null}
    </DashboardLayout>
  );
}
