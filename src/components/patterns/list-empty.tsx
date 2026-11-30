import Link from "next/link";
import { SearchXIcon, type LucideIcon } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonVariants } from "@/components/ui/button";

/** Nothing has been added yet: explain, and offer the first step. */
export function NoRecords(props: React.ComponentProps<typeof EmptyState> & { icon?: LucideIcon }) {
  return <EmptyState {...props} />;
}

/** Records exist but the current search or filter hides them all. */
export function NoMatches({ clearHref }: { clearHref: string }) {
  return (
    <EmptyState
      icon={SearchXIcon}
      title="No matches"
      description="Nothing fits the current search and filter."
      action={
        <Link href={clearHref} className={buttonVariants({ variant: "outline" })}>
          Clear search and filter
        </Link>
      }
    />
  );
}
