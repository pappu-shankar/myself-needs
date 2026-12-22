import { cn } from "@/lib/utils";

/** A value against a limit. The words beside it carry the meaning; the bar is a picture of them. */
export function Meter({
  percent,
  tone = "primary",
  className,
}: {
  percent: number;
  tone?: "primary" | "warning" | "destructive";
  className?: string;
}) {
  const width = Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) : 0;
  return (
    <span aria-hidden="true" className={cn("block h-1.5 rounded-full bg-muted", className)}>
      <span
        className={cn(
          "block h-full rounded-full",
          tone === "primary" && "bg-primary",
          tone === "warning" && "bg-warning",
          tone === "destructive" && "bg-destructive",
        )}
        style={{ width: `${width}%` }}
      />
    </span>
  );
}
