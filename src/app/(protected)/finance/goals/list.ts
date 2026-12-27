export const STATUSES = ["active", "archived", "all"] as const;

export type GoalStatus = (typeof STATUSES)[number];

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** Anything unknown falls back to active goals. */
export function parseGoalStatus(value: string | string[] | undefined): GoalStatus {
  return STATUSES.find((status) => status === first(value)) ?? "active";
}

export function filterGoals<T extends { archivedAt: string | null }>(
  goals: T[],
  status: GoalStatus,
): T[] {
  return goals.filter((g) => status === "all" || (status === "archived") === Boolean(g.archivedAt));
}
