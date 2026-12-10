import type { ListState } from "@/lib/list-params";

export const SPEC = {
  statuses: ["active", "archived", "all"],
  sorts: ["renewal", "name", "type"],
} as const;

type Status = (typeof SPEC.statuses)[number];
type Sort = (typeof SPEC.sorts)[number];

interface Listed {
  id: number;
  provider: string;
  name: string;
  type: string;
  renewalDate: string | null;
  archivedAt: string | null;
}

/** Policies with no renewal date sort first, as the stored order always has. */
export function filterPolicies<T extends Listed>(
  policies: T[],
  { query, status, sort }: ListState<Status, Sort>,
): T[] {
  const needle = query.toLowerCase();
  const label = (p: T) => `${p.provider} — ${p.name}`;
  const byLabel = (a: T, b: T) => label(a).localeCompare(label(b));
  const compare: Record<Sort, (a: T, b: T) => number> = {
    renewal: (a, b) => (a.renewalDate ?? "").localeCompare(b.renewalDate ?? "") || a.id - b.id,
    name: byLabel,
    type: (a, b) => a.type.localeCompare(b.type) || byLabel(a, b),
  };
  return policies
    .filter((p) => status === "all" || (status === "archived") === Boolean(p.archivedAt))
    .filter((p) => label(p).toLowerCase().includes(needle))
    .sort(compare[sort]);
}
