import { formatMoney, formatPercent } from "@/lib/format";
import { GainLoss } from "@/components/ui/gain-loss";

/** Whole-unit money, the way every figure on the overview is written. */
export function fmt(minor: number, currency: string): string {
  return formatMoney({ minor, currency }, { wholeUnits: true });
}

/** A change in money: arrow, sign and colour from `GainLoss`, magnitude from `fmt`. */
export function MoneyChange({ minor, currency }: { minor: number; currency: string }) {
  return <GainLoss value={minor}>{fmt(Math.abs(minor), currency)}</GainLoss>;
}

/** A rate of return (a fraction); `null` is "—". */
export function RateChange({ rate, decimals = 1 }: { rate: number | null; decimals?: number }) {
  if (rate === null || !Number.isFinite(rate)) return <>{formatPercent(rate, decimals)}</>;
  return <GainLoss value={rate}>{formatPercent(Math.abs(rate), decimals)}</GainLoss>;
}

/** A numeric column that phones hide; its value folds under the name instead. */
export const WIDE = "hidden md:table-cell text-right tabular-nums";

/** The folded copy of the hidden columns, shown under the name below 768px. */
export function Folded({ children }: { children: React.ReactNode }) {
  return (
    <span className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground tabular-nums md:hidden">
      {children}
    </span>
  );
}
