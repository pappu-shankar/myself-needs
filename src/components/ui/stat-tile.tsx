import * as React from "react";
import { cn } from "@/lib/utils";

/** Figures that belong together, in one card divided by hairlines. */
export function StatStrip({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex flex-wrap gap-px overflow-hidden rounded-xl border bg-border shadow-xs *:grow *:basis-[9.5rem] *:rounded-none *:border-0 *:shadow-none",
        className,
      )}
      {...props}
    />
  );
}

/** One headline figure. Pass the value already formatted. */
export function StatTile({
  label,
  value,
  hint,
  className,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  hint?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-1 rounded-xl border bg-card p-4 shadow-xs",
        className,
      )}
    >
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-2xl font-semibold [overflow-wrap:anywhere] tabular-nums">{value}</p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
