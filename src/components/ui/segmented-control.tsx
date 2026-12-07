import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** A small set of views held in the URL, e.g. a date range. */
export function SegmentedControl({
  label,
  options,
  value,
  className,
}: {
  label: string;
  options: ReadonlyArray<{ value: string; label: React.ReactNode; href: string }>;
  value: string;
  className?: string;
}) {
  return (
    <nav
      aria-label={label}
      className={cn("inline-flex gap-0.5 rounded-lg bg-muted p-0.5", className)}
    >
      {options.map((option) => (
        <Link
          key={option.value}
          href={option.href}
          aria-current={option.value === value ? "true" : undefined}
          className="rounded-md px-3 py-1 text-sm font-medium text-muted-foreground focus-ring hover:text-foreground aria-current:bg-background aria-current:text-foreground aria-current:shadow-sm pointer-coarse:py-2.5"
        >
          {option.label}
        </Link>
      ))}
    </nav>
  );
}
