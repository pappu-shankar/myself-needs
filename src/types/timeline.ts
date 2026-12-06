/** One dated thing on the calendar. Each module returns these; the page composes them. */
export type TimelineModule = "finance" | "health" | "mental" | "plans" | "house" | "fashion";

export interface TimelineItem {
  /** Unique within its module and kind, e.g. a row id. */
  id: string;
  /** Local calendar day, `YYYY-MM-DD` (see `src/lib/dates.ts`). */
  date: string;
  module: TimelineModule;
  /** What sort of thing it is, e.g. "recurring-due", "renewal", "workout". */
  kind: string;
  title: string;
  subtitle?: string;
  /** Where the item opens. */
  href: string;
  /** Planned or due in the future, due now and not done, or already done. */
  status: "upcoming" | "due" | "done";
}
