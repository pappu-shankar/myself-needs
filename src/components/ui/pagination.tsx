import Link from "next/link";
import { buttonVariants } from "./button";

/** Keyset pagination for history lists: newest first, then older pages. */
export function CursorPagination({
  olderHref,
  newestHref,
}: {
  /** Absent on the last page. */
  olderHref?: string;
  /** Absent on the first page. */
  newestHref?: string;
}) {
  if (!olderHref && !newestHref) return null;
  return (
    <nav aria-label="Pagination" className="flex justify-between gap-2">
      {newestHref ? (
        <Link href={newestHref} className={buttonVariants({ variant: "outline" })}>
          Newest
        </Link>
      ) : (
        <span />
      )}
      {olderHref && (
        <Link href={olderHref} className={buttonVariants({ variant: "outline" })}>
          Older
        </Link>
      )}
    </nav>
  );
}
