import type { ListState } from "@/lib/list-params";

export const SPEC = {
  statuses: ["active", "archived", "all"],
  sorts: ["start", "note", "type"],
} as const;

type Status = (typeof SPEC.statuses)[number];
type Sort = (typeof SPEC.sorts)[number];

interface Listed {
  id: number;
  note: string | null;
  type: string;
  startDate: string;
  accountName: string | null;
  categoryName: string | null;
  archivedAt: string | null;
}

/** A paused rule is still active (it can be resumed); only archiving retires one. */
export function filterRules<T extends Listed>(
  rules: T[],
  { query, status, sort }: ListState<Status, Sort>,
): T[] {
  const needle = query.toLowerCase();
  const byNote = (a: T, b: T) => (a.note ?? "").localeCompare(b.note ?? "") || a.id - b.id;
  const compare: Record<Sort, (a: T, b: T) => number> = {
    start: (a, b) => a.startDate.localeCompare(b.startDate) || a.id - b.id,
    note: byNote,
    type: (a, b) => a.type.localeCompare(b.type) || byNote(a, b),
  };
  return rules
    .filter((r) => status === "all" || (status === "archived") === Boolean(r.archivedAt))
    .filter((r) =>
      [r.note, r.accountName, r.categoryName].some((text) => text?.toLowerCase().includes(needle)),
    )
    .sort(compare[sort]);
}
