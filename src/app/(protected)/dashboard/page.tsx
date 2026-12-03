import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { getNetWorth } from "@/modules/finance";
import { getGymDashboardSummary, getLatestMetricSummary } from "@/modules/health";
import { getActiveMedicationsCount } from "@/modules/mental";
import { getActiveGoalsCount } from "@/modules/plans";
import Link from "next/link";
import { MoneyFigure } from "../finance/_components/money";
import { todayIso } from "@/lib/dates";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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
    <>
      <PageHeader
        title="Dashboard"
        description="A cross-module overview — finance, health, training, mental, and plans."
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total balance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums">
              <MoneyFigure aggregate={totalBalance} />
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Latest health metric
            </CardTitle>
          </CardHeader>
          <CardContent>
            {latestMetric ? (
              <p className="tabular-nums">
                {latestMetric.label}: {latestMetric.value ?? "—"}{" "}
                <span className="text-sm text-muted-foreground">({latestMetric.date})</span>
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">No entries yet</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Training this week
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums">
              {gym.sessionsThisWeek}
              <span className="text-base font-normal text-muted-foreground">
                {" "}
                / {gym.weeklyGoal}
              </span>
            </p>
            <p className="text-sm text-muted-foreground">
              {gym.activeWorkoutName ? (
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
              )}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Mental health medications
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums">{activeMedicationsCount}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Active goals
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums">{activeGoalsCount}</p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
