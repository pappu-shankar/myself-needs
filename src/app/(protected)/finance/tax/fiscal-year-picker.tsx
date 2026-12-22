import { SegmentedControl } from "@/components/ui/segmented-control";

/**
 * FY switcher as plain links (`?fy=2025-26`) — works without client JS and
 * keeps the chosen FY in the URL so it survives refreshes and can be bookmarked.
 */
export function FiscalYearPicker({
  basePath,
  years,
  selected,
  current,
}: {
  basePath: string;
  /** FY labels, newest first. */
  years: string[];
  selected: string;
  current: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-muted-foreground">Financial year:</span>
      <SegmentedControl
        label="Financial year"
        className="max-w-full flex-wrap"
        value={selected}
        options={years.map((fy) => ({
          value: fy,
          label: `FY ${fy}${fy === current ? " (current)" : ""}`,
          href: `${basePath}?fy=${fy}`,
        }))}
      />
    </div>
  );
}
