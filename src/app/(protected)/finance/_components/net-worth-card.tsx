import { getNetWorthTrend } from "@/modules/finance";
import { Card, CardContent } from "@/components/ui/card";
import { Sparkline } from "@/components/ui/sparkline";
import { parseIsoDate } from "@/lib/dates";
import { fmt } from "./overview-format";

const MONTH = new Intl.DateTimeFormat("en-IN", { month: "short" });

/** The one figure the money screens are about, with its last six months. */
export function NetWorthCard({
  valueMinor,
  currency,
  note,
  children,
}: {
  valueMinor: number;
  currency: string;
  note?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const trend = getNetWorthTrend(6);
  return (
    <Card>
      <CardContent className="flex flex-col gap-3">
        <div>
          <h2 className="text-sm text-muted-foreground">Net worth</h2>
          <p className="text-4xl font-semibold tracking-tight tabular-nums md:text-5xl">
            {fmt(valueMinor, currency)}
          </p>
          {note && <p className="mt-1 text-sm text-muted-foreground">{note}</p>}
        </div>
        <Sparkline
          points={trend.map((p) => p.netWorth.baseMinor)}
          labels={trend.map((p) => MONTH.format(parseIsoDate(`${p.month}-01`)))}
        />
        {children}
      </CardContent>
    </Card>
  );
}
