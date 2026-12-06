import Link from "next/link";
import { CircleAlertIcon, CircleCheckIcon, CircleIcon } from "lucide-react";
import type { TimelineItem } from "@/types/timeline";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import {
  calendarHref,
  dayLabel,
  groupByDay,
  monthLabel,
  WEEKDAY_HEADERS,
  type MonthGrid,
} from "./month";

/** Shape and words, not colour alone: ring = upcoming, alert = due, tick = done. */
const STATUS = {
  upcoming: { label: "Upcoming", icon: CircleIcon, tone: "text-muted-foreground" },
  due: { label: "Due", icon: CircleAlertIcon, tone: "text-warning" },
  done: { label: "Done", icon: CircleCheckIcon, tone: "text-success" },
} as const;

const MODULE_LABEL: Record<TimelineItem["module"], string> = {
  finance: "Finance",
  health: "Health",
  mental: "Mental",
  plans: "Plans",
  house: "House",
  fashion: "Fashion",
};

const MAX_PER_DAY = 3;

function StatusMark({ status, withText }: { status: TimelineItem["status"]; withText?: boolean }) {
  const { label, icon: Icon, tone } = STATUS[status];
  return (
    <>
      <Icon aria-hidden="true" className={cn("size-3.5 shrink-0", tone)} />
      <span className={withText ? "text-xs text-muted-foreground" : "sr-only"}>{label}</span>
    </>
  );
}

export interface CalendarViewProps {
  grid: MonthGrid;
  items: readonly TimelineItem[];
  today: string;
  /** The day opened in the agenda, if any. */
  selectedDay: string | null;
}

/** The month grid (md and up) and the agenda (always), from the same items. */
export function CalendarView({ grid, items, today, selectedDay }: CalendarViewProps) {
  const byDay = groupByDay(items);
  const agendaDays = [...byDay.keys()].filter((d) => d >= grid.first && d <= grid.last).sort();

  return (
    <div className="flex flex-col gap-6">
      <Card className="hidden py-0 md:block">
        <table className="w-full table-fixed border-collapse">
          <caption className="sr-only">
            {monthLabel(grid.month)}, weeks start on Monday. Days with items list them; use the
            agenda below for the full list.
          </caption>
          <thead>
            <tr>
              {WEEKDAY_HEADERS.map((day) => (
                <th
                  key={day.long}
                  scope="col"
                  className="border-b px-2 py-2 text-left text-xs font-medium text-muted-foreground"
                >
                  <abbr title={day.long} className="no-underline">
                    {day.short}
                  </abbr>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.weeks.map((week) => (
              <tr key={week[0]}>
                {week.map((date) => {
                  const inMonth = date >= grid.first && date <= grid.last;
                  const dayItems = byDay.get(date) ?? [];
                  const shown = dayItems.slice(0, MAX_PER_DAY);
                  const extra = dayItems.length - shown.length;
                  const isToday = date === today;
                  return (
                    <td
                      key={date}
                      aria-label={`${dayLabel(date)}, ${dayItems.length} ${dayItems.length === 1 ? "item" : "items"}`}
                      aria-current={isToday ? "date" : undefined}
                      data-has-items={dayItems.length > 0 || undefined}
                      className={cn(
                        "h-28 border-r border-b p-1.5 align-top last:border-r-0",
                        !inMonth && "bg-muted/40 text-muted-foreground",
                        dayItems.length > 0 && inMonth && "bg-primary/5",
                      )}
                    >
                      <div className="flex flex-col gap-1">
                        <Link
                          href={`${calendarHref(grid.month, date)}#agenda`}
                          aria-hidden={dayItems.length === 0 || undefined}
                          tabIndex={dayItems.length === 0 ? -1 : undefined}
                          className={cn(
                            "inline-flex size-6 items-center justify-center rounded-full text-xs font-medium pointer-coarse:size-11",
                            isToday && "bg-primary text-primary-foreground",
                          )}
                        >
                          {Number(date.slice(8))}
                        </Link>
                        <ul className="flex flex-col gap-0.5">
                          {shown.map((item) => (
                            <li key={`${item.module}:${item.kind}:${item.id}`}>
                              <Link
                                href={item.href}
                                className="flex min-h-6 items-center gap-1 rounded-md px-1 text-xs hover:bg-muted pointer-coarse:min-h-11"
                              >
                                <StatusMark status={item.status} />
                                <span className="truncate">{item.title}</span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                        {extra > 0 && (
                          <Link
                            href={`${calendarHref(grid.month, date)}#agenda`}
                            className="inline-flex min-h-6 items-center rounded-md px-1 text-xs font-medium text-primary hover:underline pointer-coarse:min-h-11"
                          >
                            +{extra} more
                          </Link>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <section id="agenda" aria-labelledby="agenda-heading" className="scroll-mt-4">
        <h2 id="agenda-heading" className="mb-3 text-lg font-semibold">
          Agenda for {monthLabel(grid.month)}
        </h2>
        {agendaDays.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
            Nothing is scheduled this month.
          </p>
        ) : (
          <ol className="flex flex-col gap-4">
            {agendaDays.map((date) => (
              <li
                key={date}
                aria-label={dayLabel(date)}
                data-selected={date === selectedDay || undefined}
                className={cn(
                  "rounded-lg border p-3 data-[selected]:border-primary data-[selected]:ring-2 data-[selected]:ring-primary/30",
                )}
              >
                <h3 className="text-sm font-medium">
                  {dayLabel(date)}
                  {date === today && <span className="ml-2 text-primary">Today</span>}
                </h3>
                <ul className="mt-2 flex flex-col">
                  {byDay.get(date)!.map((item) => (
                    <li key={`${item.module}:${item.kind}:${item.id}`}>
                      <Link
                        href={item.href}
                        className="flex min-h-11 items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted"
                      >
                        <StatusMark status={item.status} withText />
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-sm font-medium">{item.title}</span>
                          <span className="truncate text-xs text-muted-foreground">
                            {MODULE_LABEL[item.module]}
                            {item.subtitle ? ` · ${item.subtitle}` : ""}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
