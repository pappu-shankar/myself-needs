import * as React from "react";
import { ArrowDownRightIcon, ArrowUpRightIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A change in value. The sign and the arrow carry the meaning, the colour only
 * reinforces it, so it reads the same without colour vision.
 *
 * `value` decides direction; `children` is the already-formatted magnitude
 * (use `formatMoney` or `formatPercent` on the absolute value).
 */
export function GainLoss({
  value,
  children,
  showIcon = true,
  className,
}: {
  value: number;
  children: React.ReactNode;
  showIcon?: boolean;
  className?: string;
}) {
  const direction = value > 0 ? "gain" : value < 0 ? "loss" : "flat";
  const Icon = direction === "gain" ? ArrowUpRightIcon : ArrowDownRightIcon;

  return (
    <span
      data-direction={direction}
      className={cn(
        "inline-flex items-center gap-0.5 tabular-nums",
        direction === "gain" && "text-gain",
        direction === "loss" && "text-loss",
        direction === "flat" && "text-muted-foreground",
        className,
      )}
    >
      {showIcon && direction !== "flat" && <Icon aria-hidden="true" className="size-3.5" />}
      <span aria-hidden="true">{direction === "gain" ? "+" : direction === "loss" ? "−" : ""}</span>
      <span className="sr-only">
        {direction === "gain" ? "Up " : direction === "loss" ? "Down " : ""}
      </span>
      {children}
    </span>
  );
}
