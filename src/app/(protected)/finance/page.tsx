import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/modules/core/session/guard";
import { attributionHeadline, getFinanceOverview, getUnusualSpending } from "@/modules/finance";
import { buttonVariants } from "@/components/ui/button";
import { DashboardPage } from "@/components/patterns/page-templates";
import { GettingStartedChecklist } from "./getting-started-checklist";
import { fmt } from "./_components/overview-format";
import { NetWorthCard } from "./_components/net-worth-card";
import {
  AttentionPanel,
  GoalsPanel,
  LastMonthPanel,
  LiquidityPanel,
} from "./_components/overview-panels";
import { StatementTable } from "./_components/overview-statement";
import { UnusualSpendingCard } from "./_components/unusual-spending-card";

export const metadata: Metadata = {
  title: "Finance — Personal Life OS",
};

export default async function FinancePage() {
  await requireUser();

  const overview = getFinanceOverview();
  const { tree, attribution: attr, baseCurrency: cur, gettingStarted } = overview;
  const { done } = gettingStarted;

  const gettingStartedSteps = [
    {
      label: "Add an account",
      description: "A bank account, card, or loan — everything else is recorded against one.",
      href: "/finance/accounts",
      done: done.accounts,
    },
    {
      label: "Add a category",
      description: "How income and expenses get grouped — e.g. Salary, Groceries, Rent.",
      href: "/finance/categories",
      done: done.categories,
    },
    {
      label: "Log a transaction",
      description: "An income, expense, or transfer against an account and category.",
      href: "/finance/transactions",
      done: done.transactions,
    },
    {
      label: "Set a budget",
      description: "A monthly limit for a category, checked against what you've actually spent.",
      href: "/finance/budgets",
      done: done.budgets,
    },
  ];

  return (
    <>
      {gettingStarted.show && <GettingStartedChecklist steps={gettingStartedSteps} />}
      <DashboardPage title="Finance overview" actions={<QuickActions />}>
        <div className="lg:col-span-2">
          <NetWorthCard
            valueMinor={tree.totalValueMinor}
            currency={cur}
            note={attributionHint(attr, cur)}
          >
            <dl className="grid grid-cols-2 gap-3 border-t pt-3 sm:grid-cols-3">
              <Fact label="You own">{fmt(overview.assetTotalMinor, cur)}</Fact>
              <Fact label="You owe">{fmt(-(tree.liabilities?.valueMinor ?? 0) || 0, cur)}</Fact>
              <Fact label="Profit so far">{fmt(tree.totalPlMinor, cur)}</Fact>
            </dl>
          </NetWorthCard>
        </div>
        <div className="lg:col-span-2">
          <StatementTable tree={tree} assetTotal={overview.assetTotalMinor} currency={cur} />
        </div>
        <LiquidityPanel
          liquid={overview.liquidityMinor.liquid}
          semiLiquid={overview.liquidityMinor.semi_liquid}
          illiquid={overview.liquidityMinor.illiquid}
          currency={cur}
        />
        <LastMonthPanel attr={attr} cashFlow={overview.cashFlow} currency={cur} />
        <AttentionPanel insights={overview.attention} />
        <UnusualSpendingCard flags={getUnusualSpending()} />
        {overview.goals.length > 0 && <GoalsPanel goals={overview.goals} />}
      </DashboardPage>
    </>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-semibold tabular-nums">{children}</dd>
    </div>
  );
}

function attributionHint(attr: Parameters<typeof attributionHeadline>[0], currency: string) {
  const { savedMinor, marketsMinor } = attributionHeadline(attr);
  const parts: string[] = [];
  if (savedMinor !== null) parts.push("you saved " + fmt(savedMinor, currency));
  if (marketsMinor !== null) {
    parts.push(
      "markets " + (marketsMinor >= 0 ? "added " : "took ") + fmt(Math.abs(marketsMinor), currency),
    );
  }
  return parts.length === 0 ? undefined : `Last month: ${parts.join(" and ")}`;
}

function QuickActions() {
  return (
    <>
      <Link href="/finance/transactions" className={buttonVariants()}>
        Add transaction
      </Link>
      <Link href="/finance/import" className={buttonVariants({ variant: "outline" })}>
        Import
      </Link>
      <Link href="/finance/recurring" className={buttonVariants({ variant: "outline" })}>
        Recurring
      </Link>
    </>
  );
}
