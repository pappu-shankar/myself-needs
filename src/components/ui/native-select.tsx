import * as React from "react";
import { ChevronDownIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { controlClasses, controlHeight } from "./control";

/**
 * A real `<select>`: it keeps the platform picker on phones, works in a plain
 * form submission and needs no JavaScript. `className` styles the wrapper.
 */
export function NativeSelect({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <span data-slot="native-select" className={cn("relative block w-full", className)}>
      <select className={cn(controlClasses, controlHeight, "appearance-none pr-9")} {...props}>
        {children}
      </select>
      <ChevronDownIcon
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground"
      />
    </span>
  );
}
