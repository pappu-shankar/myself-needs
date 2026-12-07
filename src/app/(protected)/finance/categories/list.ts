import type { ListState } from "@/lib/list-params";

export const SPEC = {
  statuses: ["active", "archived", "all"],
  sorts: ["name", "newest", "type"],
} as const;

type Status = (typeof SPEC.statuses)[number];
type Sort = (typeof SPEC.sorts)[number];

interface Listed {
  id: number;
  name: string;
  type: string;
  archivedAt: string | null;
}

/** Categories are a short list, so it is filtered after loading. */
export function filterCategories<T extends Listed>(
  categories: T[],
  { query, status, sort }: ListState<Status, Sort>,
): T[] {
  const needle = query.toLowerCase();
  const byName = (a: T, b: T) => a.name.localeCompare(b.name);
  const compare: Record<Sort, (a: T, b: T) => number> = {
    name: byName,
    newest: (a, b) => b.id - a.id,
    type: (a, b) => a.type.localeCompare(b.type) || byName(a, b),
  };
  return categories
    .filter((c) => status === "all" || (status === "archived") === Boolean(c.archivedAt))
    .filter((c) => c.name.toLowerCase().includes(needle))
    .sort(compare[sort]);
}
