import Form from "next/form";
import { SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { listHref, type ListSpec, type ListState } from "@/lib/list-params";

/**
 * Status tabs, search and sort for a list whose state is in the URL. It submits
 * with GET, so it works before (and without) JavaScript.
 */
export function ListToolbar<TStatus extends string, TSort extends string>({
  path,
  spec,
  state,
  statusLabels,
  sortLabels,
  searchLabel,
}: {
  path: string;
  spec: ListSpec<TStatus, TSort>;
  state: ListState<TStatus, TSort>;
  statusLabels: Record<TStatus, string>;
  sortLabels: Record<TSort, string>;
  searchLabel: string;
}) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <SegmentedControl
        label="Filter by status"
        className="self-start"
        value={state.status}
        options={spec.statuses.map((status) => ({
          value: status,
          label: statusLabels[status],
          href: listHref(path, state, spec, { status }),
        }))}
      />
      <Form action={path} role="search" className="flex flex-wrap items-center gap-2">
        {state.status !== spec.statuses[0] && (
          <input type="hidden" name="status" value={state.status} />
        )}
        <Input
          // Remounts when the URL changes, e.g. after "Clear".
          key={state.query}
          type="search"
          name="q"
          aria-label={searchLabel}
          placeholder={searchLabel}
          defaultValue={state.query}
          // Its own row on a phone, so the placeholder reads in full.
          className="min-w-0 basis-full md:w-56 md:flex-none md:basis-auto"
        />
        <NativeSelect
          key={state.sort}
          name="sort"
          aria-label="Sort by"
          defaultValue={state.sort}
          className="min-w-0 flex-1 md:w-auto md:flex-none"
        >
          {spec.sorts.map((sort) => (
            <option key={sort} value={sort}>
              Sort: {sortLabels[sort]}
            </option>
          ))}
        </NativeSelect>
        <Button type="submit" variant="outline" size="icon">
          <SearchIcon />
          <span className="sr-only">Apply</span>
        </Button>
      </Form>
    </div>
  );
}
