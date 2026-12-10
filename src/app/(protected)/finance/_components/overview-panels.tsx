import Link from "next/link";
import {
  savingsRateOf,
  type CashFlowStatement,
  type GoalProgress,
  type Insight,
  type WealthAttribution,
} from "@/modules/finance";
import { formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fmt, MoneyChange } from "./overview-format";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="tabular-nums">{children}</dd>
    </div>
  );
}

export function LiquidityPanel({
  liquid,
  semiLiquid,
  illiquid,
  currency,
}: {
  liquid: number;
  semiLiquid: number;
  illiquid: number;
  currency: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>How soon you can use it</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="space-y-2 text-sm">
          <Row label="Liquid">{fmt(liquid, currency)}</Row>
          <Row label="Semi-liquid">{fmt(semiLiquid, currency)}</Row>
          <Row label="Illiquid">{fmt(illiquid, currency)}</Row>
        </dl>
      </CardContent>
    </Card>
  );
}

export function LastMonthPanel({
  attr,
  cashFlow,
  currency,
}: {
  attr: WealthAttribution;
  cashFlow: CashFlowStatement;
  currency: string;
}) {
  const income = cashFlow.operating.inflow.baseMinor;
  const spent = cashFlow.operating.outflow.baseMinor;
  const invested = cashFlow.disposition.investedMinor;
  const loanRepaid = Math.abs(attr.debtReduction.minor);
  const inBank = cashFlow.disposition.savedMinor;
  const savingsRate = savingsRateOf(income, spent);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Last month</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="space-y-2 text-sm">
          <Row label="Income">{fmt(income, currency)}</Row>
          <Row label="Spent">{fmt(spent, currency)}</Row>
          <Row label="Invested">{fmt(invested, currency)}</Row>
          {loanRepaid > 0 && <Row label="Loan repaid">{fmt(loanRepaid, currency)}</Row>}
          <Row label="Kept in bank">
            {inBank === 0 ? (
              fmt(inBank, currency)
            ) : (
              <MoneyChange minor={inBank} currency={currency} />
            )}
          </Row>
          {savingsRate !== null && (
            <div className="flex justify-between border-t pt-2">
              <dt className="font-medium text-muted-foreground">Savings rate</dt>
              <dd className="font-medium tabular-nums">{formatPercent(savingsRate, 0)}</dd>
            </div>
          )}
        </dl>
      </CardContent>
    </Card>
  );
}

export function AttentionPanel({ insights }: { insights: Insight[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Needs attention</CardTitle>
      </CardHeader>
      <CardContent>
        {insights.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing right now.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {insights.map((insight) => (
              <li key={insight.id}>
                <Link
                  href={insight.link}
                  className="inline-flex min-h-6 items-center text-muted-foreground hover:text-foreground hover:underline pointer-coarse:min-h-11"
                >
                  {insight.message}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export function GoalsPanel({
  goals,
}: {
  goals: { id: number; name: string; priority: string; progress: GoalProgress }[];
}) {
  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          Goals
          <Link href="/finance/goals" className="text-sm font-normal text-primary hover:underline">
            All goals
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {goals.map((g) => {
          const pct = g.progress.fundedFraction;
          return (
            <div key={g.id} className="flex items-center gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-medium">{g.name}</span>
                  <span className="text-xs text-muted-foreground capitalize">{g.priority}</span>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all",
                        (pct ?? 0) >= 1
                          ? "bg-success"
                          : (pct ?? 0) >= 0.5
                            ? "bg-primary"
                            : "bg-warning",
                      )}
                      style={{ width: `${Math.min(100, Math.round((pct ?? 0) * 100))}%` }}
                    />
                  </div>
                  <span className="w-12 text-right text-xs text-muted-foreground tabular-nums">
                    {pct !== null ? formatPercent(pct, 0) : "—"}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm tabular-nums">
                  {fmt(g.progress.fundedMinor, g.progress.currency)}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  of {fmt(g.progress.targetMinor, g.progress.currency)}
                </p>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
