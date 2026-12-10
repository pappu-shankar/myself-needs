import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { todayIso } from "@/lib/dates";
import { getMetrics, getMetricTrend, getMedications, getTodaysMedications } from "@/modules/health";
import { HEALTH_METRIC_TYPES, type HealthMetricType } from "@/modules/health/contracts";
import { DetailPage } from "@/components/patterns/page-templates";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { NavCard } from "@/components/ui/nav-card";
import { MetricForm } from "./metric-form";
import { MetricTrendChart } from "./metric-trend-chart";
import { MedicationForm } from "./medication-form";
import { TodaysMedications } from "./todays-medications";

export const metadata: Metadata = {
  title: "Health — Personal Life OS",
};

export default async function HealthPage() {
  await requireUser();
  const metrics = getMetrics();
  const medications = getMedications();
  const today = todayIso();
  const todaysMedications = getTodaysMedications(today);

  const trendsByType = Object.fromEntries(
    HEALTH_METRIC_TYPES.map((t) => [t, getMetricTrend(t)]),
  ) as Record<HealthMetricType, ReturnType<typeof getMetricTrend>>;

  return (
    <DetailPage title="Health" description="Vitals, medications and training.">
      <NavCard
        href="/health/gym"
        title="Gym & training"
        description="Routines, live workouts, progression, recovery and body composition."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-medium">Add entry</CardTitle>
        </CardHeader>
        <CardContent>
          <MetricForm />
        </CardContent>
      </Card>

      <MetricTrendChart trendsByType={trendsByType} />

      {metrics.length === 0 ? (
        <EmptyState
          title="No entries yet"
          description="Add your first metric above to start tracking."
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Label</TableHead>
                <TableHead className="text-right">Value</TableHead>
                <TableHead className="hidden md:table-cell">Note</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {metrics.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="tabular-nums">{m.date}</TableCell>
                  <TableCell>
                    {m.label}
                    {m.note && (
                      <span className="block text-xs text-muted-foreground md:hidden">
                        {m.note}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {m.value ?? "—"} {m.unit}
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">
                    {m.note ?? ""}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-medium">Today&apos;s medications</CardTitle>
        </CardHeader>
        <CardContent>
          <TodaysMedications medications={todaysMedications} today={today} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-medium">Add medication</CardTitle>
        </CardHeader>
        <CardContent>
          <MedicationForm />
          {medications.length > 0 && (
            <p className="mt-4 text-sm text-muted-foreground">
              {medications.map((m) => m.name).join(", ")}
            </p>
          )}
        </CardContent>
      </Card>
    </DetailPage>
  );
}
