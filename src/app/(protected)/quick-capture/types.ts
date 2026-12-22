import type { SpaceModule } from "@/modules/core/auth/spaces-store";

export const QUICK_TABS = ["expense", "metric", "checkin", "goal"] as const;
export type QuickTab = (typeof QUICK_TABS)[number];

/** Each tab belongs to one module; a space only gets the tabs of its enabled modules. */
export const TAB_MODULE: Record<QuickTab, SpaceModule> = {
  expense: "finance",
  metric: "health",
  checkin: "health",
  goal: "plans",
};

export const TAB_LABEL: Record<QuickTab, string> = {
  expense: "Money",
  metric: "Weight",
  checkin: "Check-in",
  goal: "Goal",
};

export function visibleTabs(enabledModules: readonly SpaceModule[] | null): QuickTab[] {
  return QUICK_TABS.filter(
    (tab) => enabledModules === null || enabledModules.includes(TAB_MODULE[tab]),
  );
}

export interface QuickCaptureOptions {
  accounts: { id: number; name: string; currency: string }[];
  categories: { id: number; name: string; type: "income" | "expense" }[];
  goals: { id: number; name: string; progressPercent: number }[];
  metricTypes: { value: string; label: string; unit: string }[];
}
