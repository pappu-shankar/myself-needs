import { addDays, parseIsoDate, todayIso } from "@/lib/dates";

/** The Monday that starts `iso`'s week, read as a local calendar date. */
function startOfWeek(iso: string) {
  return addDays(iso, -((parseIsoDate(iso).getDay() + 6) % 7));
}

/**
 * Monday-based weeks, newest first, in the order the rows arrive. "Today" is
 * the user's local date (`todayIso`), never the UTC one, so the labels do not
 * shift by a day for anyone far from UTC.
 */
export function groupByWeek<T extends { date: string }>(rows: T[], today = todayIso()) {
  const thisWeek = startOfWeek(today);
  const lastWeek = addDays(thisWeek, -7);
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const week = startOfWeek(row.date);
    const label =
      week === thisWeek ? "This week" : week === lastWeek ? "Last week" : `Week of ${week}`;
    groups.set(label, [...(groups.get(label) ?? []), row]);
  }
  return [...groups];
}
