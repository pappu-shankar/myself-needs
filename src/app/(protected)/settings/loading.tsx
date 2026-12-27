import { Columns } from "@/components/patterns/page-templates";
import { Skeleton } from "@/components/ui/skeleton";

/** Sits under the settings layout, so the title and tabs stay put while the cards load. */
export default function SettingsLoading() {
  return (
    <div aria-busy="true" role="status">
      <span className="sr-only">Loading…</span>
      <Columns aside={<Skeleton className="h-40" />}>
        <Skeleton className="h-40" />
        <Skeleton className="h-56" />
      </Columns>
    </div>
  );
}
