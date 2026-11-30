import { Loader2Icon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Decorative inside a busy control; give it a `label` when it stands alone. */
export function Spinner({ label, className }: { label?: string; className?: string }) {
  return (
    <span role={label ? "status" : undefined} className="inline-flex">
      <Loader2Icon
        aria-hidden="true"
        className={cn("size-4 motion-safe:animate-spin", className)}
      />
      {label && <span className="sr-only">{label}</span>}
    </span>
  );
}
