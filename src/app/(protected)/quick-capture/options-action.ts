"use server";

import { getAccounts, getCategories } from "@/modules/finance";
import { DEFAULT_UNITS, HEALTH_METRIC_TYPES } from "@/modules/health";
import { getGoals } from "@/modules/plans";
import { withUser } from "@/modules/core/session/guard";
import { QUICK_TABS, type QuickCaptureOptions, type QuickTab } from "./types";

const METRIC_LABELS: Record<(typeof HEALTH_METRIC_TYPES)[number], string> = {
  weight: "Weight",
  sleep_hours: "Sleep",
  exercise_minutes: "Exercise",
  custom: "Other",
};

/**
 * The pickers for the quick-add panel, loaded when it opens rather than in the
 * layout. Read-only, so space viewers may call it; it reads whichever vault the
 * session is looking at. Only the tabs asked for are loaded. Signed out, it
 * returns empty pickers instead of redirecting: a redirect here would take the
 * page away from a form the person is still filling in (F-24).
 */
export async function quickCaptureOptionsAction(tabs: QuickTab[]): Promise<QuickCaptureOptions> {
  const wanted = new Set(tabs.filter((tab) => QUICK_TABS.includes(tab)));
  return await withUser(
    () => ({
      accounts: wanted.has("expense")
        ? getAccounts().map((a) => ({ id: a.id, name: a.name, currency: a.currency }))
        : [],
      categories: wanted.has("expense")
        ? getCategories().map((c) => ({ id: c.id, name: c.name, type: c.type }))
        : [],
      // Financial goals' progress is derived from investments, so only the
      // hand-tracked ones can be updated here.
      goals: wanted.has("goal")
        ? getGoals()
            .filter((g) => g.type === "other")
            .map((g) => ({ id: g.id, name: g.name, progressPercent: g.progressPercent ?? 0 }))
        : [],
      metricTypes: wanted.has("metric")
        ? HEALTH_METRIC_TYPES.map((value) => ({
            value,
            label: METRIC_LABELS[value],
            unit: DEFAULT_UNITS[value],
          }))
        : [],
    }),
    { signedOut: () => ({ accounts: [], categories: [], goals: [], metricTypes: [] }) },
  );
}
