import type { AmortizationRow } from "@/modules/finance/contracts";
import { formatMoneyAmount, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { groupByYear } from "./amortization-groups";

/**
 * The amortization schedule for a phone: one fold per year of EMIs, each EMI a
 * short stacked card, so nothing scrolls sideways and no column is dropped.
 * The first year starts open, because that is what someone checks first.
 */
export function AmortizationYears({
  rows,
  currency,
  className,
}: {
  rows: readonly AmortizationRow[];
  currency: string;
  className?: string;
}) {
  const amount = (minor: number) => formatMoneyAmount({ minor, currency });
  const years = groupByYear(rows);
  if (years.length === 0) {
    return (
      <p className={cn("text-sm text-muted-foreground", className)}>
        This loan has no outstanding balance.
      </p>
    );
  }

  return (
    <ul className={cn("m-0 flex list-none flex-col gap-2 p-0", className)}>
      {years.map((year) => (
        <li key={year.year} className="rounded-lg border">
          <details open={year.year === 1} className="group">
            <summary className="flex min-h-11 cursor-pointer flex-col justify-center gap-0.5 px-3 py-2 focus-ring">
              <span className="text-sm font-medium">
                Year {formatNumber(year.year)}
                <span className="font-normal text-muted-foreground">
                  {" "}
                  · EMI {formatNumber(year.firstPeriod)}
                  {year.lastPeriod > year.firstPeriod ? `–${formatNumber(year.lastPeriod)}` : ""}
                </span>
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                Interest {amount(year.interestMinor)} · Principal {amount(year.principalMinor)} ·
                Left {amount(year.closingBalanceMinor)}
              </span>
            </summary>
            <ol className="m-0 flex list-none flex-col border-t p-0">
              {year.rows.map((row) => (
                <li key={row.period} className="border-b px-3 py-2 last:border-b-0">
                  <p className="text-sm font-medium">EMI {formatNumber(row.period)}</p>
                  <dl className="mt-1 grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs">
                    <dt className="text-muted-foreground">Opening balance</dt>
                    <dd className="m-0 text-right tabular-nums">
                      {amount(row.openingBalanceMinor)}
                    </dd>
                    <dt className="text-muted-foreground">Interest</dt>
                    <dd className="m-0 text-right tabular-nums">{amount(row.interestMinor)}</dd>
                    <dt className="text-muted-foreground">Principal</dt>
                    <dd className="m-0 text-right tabular-nums">{amount(row.principalMinor)}</dd>
                    <dt className="text-muted-foreground">Closing balance</dt>
                    <dd className="m-0 text-right tabular-nums">
                      {amount(row.closingBalanceMinor)}
                    </dd>
                  </dl>
                </li>
              ))}
            </ol>
          </details>
        </li>
      ))}
    </ul>
  );
}
