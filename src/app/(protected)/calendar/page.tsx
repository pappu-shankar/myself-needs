import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { requireUser } from "@/modules/core/session/guard";
import { listMySpaces } from "@/modules/core/auth/queries";
import { getTimelineItems as getFinanceItems } from "@/modules/finance";
import { getTimelineItems as getHealthItems } from "@/modules/health";
import { getTimelineItems as getPlansItems } from "@/modules/plans";
import type { SearchParams } from "@/lib/list-params";
import { todayIso } from "@/lib/dates";
import type { TimelineItem, TimelineModule } from "@/types/timeline";
import { Alert } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { ListPage } from "@/components/patterns/page-templates";
import { CalendarView } from "./calendar-view";
import {
  buildMonthGrid,
  calendarHref,
  monthLabel,
  parseDayParam,
  parseMonthParam,
  shiftMonth,
} from "./month";

export const metadata: Metadata = {
  title: "Calendar — Personal Life OS",
};

/** Modules that contribute dated items. House, fashion and mental have none yet. */
const SOURCES: {
  module: TimelineModule;
  label: string;
  load: (from: string, to: string) => TimelineItem[];
}[] = [
  { module: "finance", label: "Finance", load: getFinanceItems },
  { module: "health", label: "Health", load: getHealthItems },
  { module: "plans", label: "Plans", load: getPlansItems },
];

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const scope = await requireUser();
  const params = await searchParams;
  const today = todayIso();
  const month = parseMonthParam(params.month, today.slice(0, 7));
  const selectedDay = parseDayParam(params.day, month);
  const grid = buildMonthGrid(month);

  // Inside a shared space only the modules it enables are visible; null means
  // the personal vault, where everything is.
  const activeSpace = listMySpaces(scope).find((s) => s.active) ?? null;
  const enabled = activeSpace ? activeSpace.modules : null;

  const items: TimelineItem[] = [];
  const failed: string[] = [];
  for (const source of SOURCES) {
    if (enabled && !enabled.includes(source.module)) continue;
    try {
      items.push(...source.load(grid.gridFrom, grid.gridTo));
    } catch {
      failed.push(source.label);
    }
  }

  const prev = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);
  const todayMonth = today.slice(0, 7);

  return (
    <ListPage
      title={monthLabel(month)}
      description="Renewals, due dates, goals and workouts from across your modules."
      actions={
        <nav aria-label="Month" className="flex items-center gap-2">
          <Link href={calendarHref(prev)} className={buttonVariants({ variant: "outline" })}>
            <ChevronLeftIcon aria-hidden="true" />
            Previous
          </Link>
          <Link
            href={calendarHref(todayMonth)}
            aria-current={month === todayMonth ? "page" : undefined}
            className={buttonVariants({ variant: "outline" })}
          >
            Today
          </Link>
          <Link href={calendarHref(next)} className={buttonVariants({ variant: "outline" })}>
            Next
            <ChevronRightIcon aria-hidden="true" />
          </Link>
        </nav>
      }
    >
      {failed.length > 0 && (
        <Alert variant="warning" title="Some items could not be loaded">
          {failed.join(", ")} could not be read, so the calendar may be missing items.
        </Alert>
      )}
      <CalendarView grid={grid} items={items} today={today} selectedDay={selectedDay} />
    </ListPage>
  );
}
