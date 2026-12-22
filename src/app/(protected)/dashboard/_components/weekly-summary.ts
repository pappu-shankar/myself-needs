/**
 * The Today page's plain-language digest of the trailing seven days (today and
 * the six before it). Pure and rule-based: figures in, sentences out.
 *
 * Trailing days rather than Monday–Sunday, so a half-finished week is never
 * compared with whole ones.
 */

import { addDays } from "@/lib/dates";
import { formatMoney } from "@/lib/format";

const WEEK_DAYS = 7;
const PREVIOUS_WEEKS = 8;
/** Fewer weeks of history than this is not a "usual week". */
const MIN_HISTORY_WEEKS = 4;
/** Within this share of the usual figure is called "about the same". */
const SAME_WITHIN = 0.05;

/** The last seven days first, then the eight weeks before, newest first. Ends included. */
export function weekWindows(today: string): { from: string; to: string }[] {
  return Array.from({ length: PREVIOUS_WEEKS + 1 }, (_, index) => {
    const to = addDays(today, -WEEK_DAYS * index);
    return { from: addDays(to, 1 - WEEK_DAYS), to };
  });
}

/** Every date of the last seven days, newest (today) first. */
export function lastSevenDates(today: string): string[] {
  return Array.from({ length: WEEK_DAYS }, (_, index) => addDays(today, -index));
}

/**
 * Doses a day, read only from unambiguous wording. `frequency` is free text, so
 * anything else is null: better no target than an invented one.
 */
export function dosesPerDay(frequency: string | null): number | null {
  const text = (frequency ?? "").trim().toLowerCase().replace(/\s+/g, " ");
  const match =
    /^(once|twice|thrice|three times|1x|2x|3x)?(?: (?:a|per) day| daily)?$|^(daily|every day)$/.exec(
      text,
    );
  if (!text || !match) return null;
  const count = match[1];
  if (count === "twice" || count === "2x") return 2;
  if (count === "thrice" || count === "three times" || count === "3x") return 3;
  // "once", "1x", "daily" and "every day".
  return 1;
}

interface DayMedication {
  frequency: string | null;
  dosesLoggedToday: number;
}

export interface DoseTally {
  /** Logged doses that count against a schedule, capped per medication per day. */
  taken: number;
  scheduled: number;
  /** Doses of medications with no readable daily schedule. */
  unscheduled: number;
}

/**
 * `days[0]` is today. A dose not yet logged today is not counted as missed: the
 * day is not over.
 */
export function tallyDoses(days: readonly (readonly DayMedication[])[]): DoseTally {
  const tally: DoseTally = { taken: 0, scheduled: 0, unscheduled: 0 };
  days.forEach((medications, daysAgo) => {
    for (const { frequency, dosesLoggedToday } of medications) {
      const expected = dosesPerDay(frequency);
      if (expected === null) {
        tally.unscheduled += dosesLoggedToday;
        continue;
      }
      const taken = Math.min(dosesLoggedToday, expected);
      tally.taken += taken;
      tally.scheduled += daysAgo === 0 ? taken : expected;
    }
  });
  return tally;
}

/**
 * The median of the earlier weeks (newest first), or null with too little
 * history or an unconvertible week. Without spending before them, the empty
 * weeks at the old end are from before tracking began and are not counted.
 */
function usualSpend(previous: readonly (number | null)[], hasEarlierSpend: boolean): number | null {
  let length = previous.length;
  if (!hasEarlierSpend) while (length > 0 && previous[length - 1] === 0) length -= 1;
  const weeks = previous.slice(0, length).filter((value) => value !== null);
  if (length < MIN_HISTORY_WEEKS || weeks.length !== length) return null;
  const sorted = weeks.sort((a, b) => a - b);
  const middle = Math.floor(length / 2);
  return length % 2 ? sorted[middle] : Math.round((sorted[middle - 1] + sorted[middle]) / 2);
}

export interface WeeklySummaryInput {
  currency: string;
  /** Base-currency minor units per window of `weekWindows`; null when unconvertible. */
  spendMinor: readonly (number | null)[];
  hasEarlierSpend: boolean;
  workouts: { current: number; previous: number };
  doses: DoseTally;
  contributions: { totalMinor: number | null; goalCount: number };
}

export interface WeeklySummaryLine {
  key: "spending" | "workouts" | "medication" | "goals";
  text: string;
}

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

function spendingText(input: WeeklySummaryInput, money: (minor: number) => string): string | null {
  const [current, ...previous] = input.spendMinor;
  const usual = usualSpend(previous, input.hasEarlierSpend);
  if (current === null || current === undefined || usual === null) return null;
  if (usual === 0) {
    if (current === 0) return null;
    return `You spent ${money(current)}. Most weeks have no recorded spending.`;
  }
  if (current === 0) return `No spending recorded. Your usual week is ${money(usual)}.`;
  const difference = current - usual;
  if (Math.abs(difference) <= usual * SAME_WITHIN) {
    return `You spent ${money(current)}, about the same as your usual ${money(usual)} a week.`;
  }
  const direction = difference > 0 ? "more" : "less";
  return `You spent ${money(current)}, ${money(Math.abs(difference))} ${direction} than your usual ${money(usual)} a week.`;
}

function workoutText({ current, previous }: WeeklySummaryInput["workouts"]): string | null {
  if (current === 0 && previous === 0) return null;
  if (current === 0) return `No workouts completed, after ${previous} the week before.`;
  const done = `${plural(current, "workout")} completed`;
  if (previous === 0) return `${done}, none the week before.`;
  if (current === previous) return `${done}, the same as the week before.`;
  const direction = current > previous ? "more" : "fewer";
  return `${done}, ${Math.abs(current - previous)} ${direction} than the week before.`;
}

function medicationText({ taken, scheduled, unscheduled }: DoseTally): string | null {
  const unplanned = `${plural(unscheduled, "dose")} of medication without a daily schedule`;
  if (scheduled === 0) return unscheduled === 0 ? null : `${unplanned} logged.`;
  const planned = `${taken} of ${plural(scheduled, "scheduled medication dose")} logged`;
  return unscheduled === 0 ? `${planned}.` : `${planned}, plus ${unplanned}.`;
}

function goalText(
  { totalMinor, goalCount }: WeeklySummaryInput["contributions"],
  money: (minor: number) => string,
): string | null {
  if (!totalMinor || goalCount === 0) return null;
  return `You added ${money(totalMinor)} towards ${plural(goalCount, "goal")}.`;
}

/** One line per area that has something to say; empty when nothing does. */
export function buildWeeklySummary(input: WeeklySummaryInput): WeeklySummaryLine[] {
  const money = (minor: number) =>
    formatMoney({ minor, currency: input.currency }, { wholeUnits: true });
  const lines: { key: WeeklySummaryLine["key"]; text: string | null }[] = [
    { key: "spending", text: spendingText(input, money) },
    { key: "workouts", text: workoutText(input.workouts) },
    { key: "medication", text: medicationText(input.doses) },
    { key: "goals", text: goalText(input.contributions, money) },
  ];
  return lines.filter((line): line is WeeklySummaryLine => line.text !== null);
}
