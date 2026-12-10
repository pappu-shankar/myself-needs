import Link from "next/link";
import type { IncomeExpenseReport } from "@/modules/finance";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Meter } from "@/components/ui/meter";
import { fmt } from "./overview-format";

/** Where this month's money went, largest first. */
export function SpendCard({ report }: { report: IncomeExpenseReport }) {
  const rows = report.categoryBreakdown.slice(0, 6);
  const largest = rows[0]?.total.baseMinor || 1;
  if (rows.length === 0) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Where this month went</h2>
        </CardTitle>
        <CardAction>
          <Link href="/finance/reports" className="text-sm text-primary hover:underline">
            Reports
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-3">
          {rows.map((row) => (
            <li key={row.categoryId}>
              <p className="mb-1 flex justify-between gap-3">
                <span className="truncate">{row.categoryName}</span>
                <span className="tabular-nums">
                  {fmt(row.total.baseMinor, report.baseCurrency)}
                </span>
              </p>
              <Meter percent={(row.total.baseMinor / largest) * 100} />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
