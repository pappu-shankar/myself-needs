/**
 * List view state lives in the URL, so a view can be bookmarked, shared with the
 * back button and rendered on the server. Defaults are left out of the URL.
 */
export type SearchParams = Record<string, string | string[] | undefined>;

export interface ListSpec<TStatus extends string, TSort extends string> {
  statuses: readonly [TStatus, ...TStatus[]];
  sorts: readonly [TSort, ...TSort[]];
}

export interface ListState<TStatus extends string, TSort extends string> {
  query: string;
  status: TStatus;
  sort: TSort;
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

function oneOf<T extends string>(allowed: readonly [T, ...T[]], value: string | undefined): T {
  return allowed.find((option) => option === value) ?? allowed[0];
}

/** Anything unknown falls back to the first (default) option. */
export function parseListParams<TStatus extends string, TSort extends string>(
  params: SearchParams,
  spec: ListSpec<TStatus, TSort>,
): ListState<TStatus, TSort> {
  return {
    query: (first(params.q) ?? "").trim().slice(0, 100),
    status: oneOf(spec.statuses, first(params.status)),
    sort: oneOf(spec.sorts, first(params.sort)),
  };
}

export function listHref<TStatus extends string, TSort extends string>(
  path: string,
  state: ListState<TStatus, TSort>,
  spec: ListSpec<TStatus, TSort>,
  patch: Partial<ListState<TStatus, TSort>> = {},
): string {
  const next = { ...state, ...patch };
  const params = new URLSearchParams();
  if (next.query) params.set("q", next.query);
  if (next.status !== spec.statuses[0]) params.set("status", next.status);
  if (next.sort !== spec.sorts[0]) params.set("sort", next.sort);
  const search = params.toString();
  return search ? `${path}?${search}` : path;
}
