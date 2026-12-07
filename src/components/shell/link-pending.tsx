"use client";

import { useLinkStatus } from "next/link";
import { Spinner } from "@/components/ui/spinner";

/** Inside a `<Link>`: shows that the navigation is under way. */
export function LinkPending() {
  const { pending } = useLinkStatus();
  return pending ? <Spinner className="ml-auto size-3" /> : null;
}
