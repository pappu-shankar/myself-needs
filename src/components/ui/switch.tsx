import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * For a setting that applies the moment it is flipped. Inside a form with a
 * Save button, use a Checkbox instead.
 */
export function Switch({ className, ...props }: Omit<React.ComponentProps<"input">, "type">) {
  return (
    <input
      type="checkbox"
      role="switch"
      data-slot="switch"
      className={cn(
        "relative h-6 w-10 shrink-0 cursor-pointer appearance-none rounded-full bg-border-strong focus-ring transition-colors duration-150 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-background after:shadow-sm after:transition-transform after:duration-150 checked:bg-primary checked:after:translate-x-4 disabled:cursor-not-allowed disabled:opacity-45",
        className,
      )}
      {...props}
    />
  );
}
