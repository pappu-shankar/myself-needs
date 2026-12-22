import { Skeleton } from "@/components/ui/skeleton";

/** Sits under the settings layout, so the title and tabs stay put while the cards load. */
export default function SettingsLoading() {
  return (
    <div aria-busy="true" role="status" className="flex flex-col gap-6">
      <span className="sr-only">Loading…</span>
      <Skeleton className="h-40" />
      <Skeleton className="h-56" />
    </div>
  );
}
