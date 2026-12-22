import { addDays, addMonths, endOfMonth, parseIsoDate, startOfMonth } from "@/lib/dates";
import type { TimelineItem } from "@/types/timeline";

/** The years the calendar will show; anything outside falls back to this month. */
const MIN_YEAR = 2000;
const MAX_YEAR = 2100;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** A real `YYYY-MM` in range, else the fallback. Never throws on a hostile param. */
export function parseMonthParam(raw: string | string[] | undefined, fallback: string): string {
  const value = first(raw)?.trim();
  const match = value && /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return fallback;
  const [year, month] = [Number(match[1]), Number(match[2])];
  if (year < MIN_YEAR || year > MAX_YEAR || month < 1 || month > 12) return fallback;
  return `${match[1]}-${match[2]}`;
}

/** A real `YYYY-MM-DD` inside `month`, else null. */
export function parseDayParam(raw: string | string[] | undefined, month: string): string | null {
  const value = first(raw)?.trim();
  if (!value || !value.startsWith(`${month}-`)) return null;
  try {
    parseIsoDate(value);
    return value;
  } catch {
    return null;
  }
}

/** The month `delta` months from `month`, clamped to the supported years. */
export function shiftMonth(month: string, delta: number): string {
  const shifted = addMonths(`${month}-01`, delta).slice(0, 7);
  return parseMonthParam(shifted, month);
}

export interface MonthGrid {
  month: string;
  /** First and last day of the month itself. */
  first: string;
  last: string;
  /** The Monday on or before the 1st, and the Sunday on or after the last day. */
  gridFrom: string;
  gridTo: string;
  /** Whole weeks, Monday first. */
  weeks: string[][];
}

/** Weeks run Monday to Sunday, matching the gym plan's training week. */
export function buildMonthGrid(month: string): MonthGrid {
  const firstDay = startOfMonth(`${month}-01`);
  const lastDay = endOfMonth(firstDay);
  const lead = (parseIsoDate(firstDay).getDay() + 6) % 7;
  const trail = 6 - ((parseIsoDate(lastDay).getDay() + 6) % 7);
  const gridFrom = addDays(firstDay, -lead);
  const gridTo = addDays(lastDay, trail);
  const weeks: string[][] = [];
  for (let start = gridFrom; start <= gridTo; start = addDays(start, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(start, i)));
  }
  return { month, first: firstDay, last: lastDay, gridFrom, gridTo, weeks };
}

const STATUS_RANK: Record<TimelineItem["status"], number> = { due: 0, upcoming: 1, done: 2 };

/** Items grouped by day; within a day, what needs attention first. */
export function groupByDay(items: readonly TimelineItem[]): Map<string, TimelineItem[]> {
  const days = new Map<string, TimelineItem[]>();
  for (const item of items) {
    const list = days.get(item.date);
    if (list) list.push(item);
    else days.set(item.date, [item]);
  }
  for (const list of days.values()) {
    list.sort(
      (a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status] || a.title.localeCompare(b.title),
    );
  }
  return days;
}

export function monthLabel(month: string): string {
  return parseIsoDate(`${month}-01`).toLocaleString("en-US", { month: "long", year: "numeric" });
}

export function dayLabel(date: string): string {
  return parseIsoDate(date).toLocaleString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export const WEEKDAY_HEADERS = [
  { short: "Mon", long: "Monday" },
  { short: "Tue", long: "Tuesday" },
  { short: "Wed", long: "Wednesday" },
  { short: "Thu", long: "Thursday" },
  { short: "Fri", long: "Friday" },
  { short: "Sat", long: "Saturday" },
  { short: "Sun", long: "Sunday" },
] as const;

export function calendarHref(month: string, day?: string | null): string {
  const params = new URLSearchParams({ month });
  if (day) params.set("day", day);
  return `/calendar?${params.toString()}`;
}
