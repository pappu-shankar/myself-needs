"use client";

import { usePathname } from "next/navigation";
import { DashboardSkeleton } from "@/components/patterns/skeletons";
import { FinanceSectionNav } from "./finance/section-nav";
import { GymNav } from "./health/gym/_components/gym-nav";

/**
 * What shows while a page's own layout and data are still on the way. The
 * section tabs of finance and the gym come from the pathname alone, so they
 * are drawn here too; otherwise they would appear later and push the page down.
 */
export default function ProtectedLoading() {
  const pathname = usePathname();
  return (
    <>
      {pathname.startsWith("/finance") && <FinanceSectionNav />}
      {pathname.startsWith("/health/gym") && <GymNav />}
      <DashboardSkeleton />
    </>
  );
}
