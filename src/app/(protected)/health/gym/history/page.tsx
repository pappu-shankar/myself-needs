import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, History, Play } from "lucide-react";
import { requireUser } from "@/modules/core/session/guard";
import { getActiveWorkout, getGymOverview, getGymSettings, listWorkouts } from "@/modules/health";
import { todayIso } from "@/lib/dates";
import { DetailPage } from "@/components/patterns/page-templates";
import { FactsCard } from "@/components/ui/side-cards";
import { NoRecords } from "@/components/patterns/list-empty";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { WorkoutList } from "./workout-list";

export const metadata: Metadata = {
  title: "History — Gym — Personal Life OS",
};

const PAGE_SIZE = 20;

function parsePage(raw: string | string[] | undefined): number {
  const value = Number.parseInt((Array.isArray(raw) ? raw[0] : raw) ?? "", 10);
  return Number.isFinite(value) && value > 1 ? Math.min(value, 100_000) : 1;
}

const pageHref = (page: number) => `/health/gym/history${page > 1 ? `?page=${page}` : ""}`;

export default async function WorkoutHistoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireUser();
  const page = parsePage((await searchParams).page);
  const { rows, total } = listWorkouts({ limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE });
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const active = getActiveWorkout();
  const { weightUnit } = getGymSettings();
  const overview = getGymOverview(todayIso());
  const plannedSessions = overview.week.filter((d) => d.routineId !== null).length;
  const linkButton = cn(buttonVariants({ variant: "outline" }), "h-11 px-3 md:h-10");

  return (
    <DetailPage
      title="History"
      aside={
        <FactsCard
          title="This week"
          href="/health/gym/plan"
          link="Plan"
          rows={[
            { label: "Planned sessions", value: plannedSessions },
            { label: "Finished sessions", value: overview.sessionsThisWeek },
          ]}
        />
      }
      description={
        total > 0
          ? `${total} finished ${total === 1 ? "workout" : "workouts"}. Open one to see its records or fix a set.`
          : "Every finished workout lands here."
      }
    >
      {active && (
        <Link
          href="/health/gym/workout"
          className="flex min-h-11 items-center gap-2 rounded-lg bg-primary/10 px-4 py-3 text-sm font-medium hover:bg-primary/15"
        >
          <Play className="size-4" aria-hidden="true" />
          {active.name} is in progress — resume it
        </Link>
      )}

      {total === 0 ? (
        <NoRecords
          icon={History}
          title="No workouts yet"
          description="Finish a workout and it shows up here with its records and muscles worked."
          action={
            <Link
              href="/health/gym/workout"
              className={cn(buttonVariants({ variant: "default" }), "h-10")}
            >
              Start a workout
            </Link>
          }
        />
      ) : rows.length === 0 ? (
        <NoRecords
          title={`There's no page ${page}`}
          description={`History has ${pages} ${pages === 1 ? "page" : "pages"}.`}
          action={
            <Link href={pageHref(1)} className={linkButton}>
              Back to the newest
            </Link>
          }
        />
      ) : (
        <>
          <WorkoutList rows={rows} weightUnit={weightUnit} />
          {pages > 1 && (
            <nav
              aria-label="History pages"
              className="mt-4 flex items-center justify-between gap-3 text-sm"
            >
              {page > 1 ? (
                <Link href={pageHref(page - 1)} className={linkButton} rel="prev">
                  <ChevronLeft aria-hidden="true" />
                  Newer
                </Link>
              ) : (
                <span />
              )}
              <span className="text-muted-foreground tabular-nums">
                Page {page} of {pages}
              </span>
              {page < pages ? (
                <Link href={pageHref(page + 1)} className={linkButton} rel="next">
                  Older
                  <ChevronRight aria-hidden="true" />
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </>
      )}
    </DetailPage>
  );
}
