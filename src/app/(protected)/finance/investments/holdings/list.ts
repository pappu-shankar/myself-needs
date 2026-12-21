import type { ListState } from "@/lib/list-params";

export const SPEC = {
  statuses: ["active", "open", "closed", "archived"],
  sorts: ["name", "value", "xirr"],
} as const;

type Status = (typeof SPEC.statuses)[number];
type Sort = (typeof SPEC.sorts)[number];

interface Listed {
  name: string;
  closed: boolean;
  archivedAt: string | null;
  currentValueMinor: number;
  xirr: number | null;
}

/**
 * Holdings are listed in several currencies, so "value" sorts within the one
 * list by the stored amount, never by a converted total.
 */
export function filterHoldings<T extends Listed>(
  holdings: T[],
  { query, status, sort }: ListState<Status, Sort>,
): T[] {
  const needle = query.toLowerCase();
  const byName = (a: T, b: T) => a.name.localeCompare(b.name);
  const compare: Record<Sort, (a: T, b: T) => number> = {
    name: byName,
    value: (a, b) => b.currentValueMinor - a.currentValueMinor || byName(a, b),
    xirr: (a, b) => (b.xirr ?? -Infinity) - (a.xirr ?? -Infinity) || byName(a, b),
  };
  return holdings
    .filter((h) => {
      if (status === "archived") return Boolean(h.archivedAt);
      if (h.archivedAt) return false;
      return status === "active" || (status === "closed") === h.closed;
    })
    .filter((h) => h.name.toLowerCase().includes(needle))
    .sort(compare[sort]);
}
