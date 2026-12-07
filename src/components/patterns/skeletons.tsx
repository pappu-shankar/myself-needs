import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

/* Loading shapes that match the page templates, so content does not jump. */

function Loading({ children }: { children: React.ReactNode }) {
  return (
    <div aria-busy="true" role="status" className="flex flex-col gap-6">
      <span className="sr-only">Loading…</span>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      {children}
    </div>
  );
}

export function ListSkeleton() {
  return (
    <Loading>
      <Skeleton className="h-9 w-full" />
      <div className="flex flex-col gap-2">
        {[0, 1, 2, 3, 4].map((row) => (
          <Skeleton key={row} className="h-12" />
        ))}
      </div>
    </Loading>
  );
}

export function DetailSkeleton() {
  return (
    <Loading>
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-80 lg:col-span-2" />
        <Skeleton className="h-48" />
      </div>
    </Loading>
  );
}

export function FormSkeleton() {
  return (
    <Loading>
      <div className="flex max-w-form flex-col gap-4">
        {[0, 1, 2, 3].map((field) => (
          <Skeleton key={field} className="h-14" />
        ))}
      </div>
    </Loading>
  );
}

export function DashboardSkeleton() {
  return (
    <Loading>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((tile) => (
          <Skeleton key={tile} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-72" />
    </Loading>
  );
}
