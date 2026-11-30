import * as React from "react";
import { cn } from "@/lib/utils";
import { controlClasses } from "./control";

/** Grows with its content where the browser supports `field-sizing`. */
export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(controlClasses, "field-sizing-content min-h-20 py-2", className)}
      {...props}
    />
  );
}
