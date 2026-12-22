import type { ListState } from "@/lib/list-params";

export const SPEC = {
  statuses: ["active", "archived", "all"],
  sorts: ["name", "balance", "type"],
} as const;

type Status = (typeof SPEC.statuses)[number];
type Sort = (typeof SPEC.sorts)[number];

interface Listed {
  name: string;
  type: string;
  balanceMinor: number;
  archivedAt: string | null;
}

/** Sorting by balance compares the raw minor-unit figure, as the table shows it. */
export function filterAccounts<T extends Listed>(
  accounts: T[],
  { query, status, sort }: ListState<Status, Sort>,
): T[] {
  const needle = query.toLowerCase();
  const byName = (a: T, b: T) => a.name.localeCompare(b.name);
  const compare: Record<Sort, (a: T, b: T) => number> = {
    name: byName,
    balance: (a, b) => b.balanceMinor - a.balanceMinor || byName(a, b),
    type: (a, b) => a.type.localeCompare(b.type) || byName(a, b),
  };
  return accounts
    .filter((a) => status === "all" || (status === "archived") === Boolean(a.archivedAt))
    .filter((a) => a.name.toLowerCase().includes(needle))
    .sort(compare[sort]);
}
