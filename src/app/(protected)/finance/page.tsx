import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/modules/core/session/guard";
import {
  getAccounts,
  getCategories,
  getTransactionsCount,
  getBudgetsForMonth,
  getNetWorthByScope,
  getWealthAttribution,
  getCashFlowStatement,
  getFinanceSettings,
  getInsights,
  getWealthTree,
  HOME_CATEGORY_SLUGS,
  type WealthTree,
  type CategoryNode,
  type WealthAttribution,
  type Insight,
  type CashFlowStatement,
} from "@/modules/finance";
import { formatMoney, formatPercent } from "@/lib/format";
import { startOfMonth, addMonths, todayIso } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { GettingStartedChecklist } from "./getting-started-checklist";

export const metadata: Metadata = {
  title: "Finance — Personal Life OS",
};

function fmt(minor: number, currency: string): string {
  return formatMoney({ minor, currency }, { wholeUnits: true });
}

function fmtSigned(minor: number, currency: string): string {
  if (minor > 0) return "+" + fmt(minor, currency);
  return fmt(minor, currency);
}

function plClass(minor: number | null): string {
  if (minor === null || minor === 0) return "";
  return minor > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400";
}

function sharePercent(part: number, whole: number): string {
  if (whole === 0) return "—";
  const pct = Math.round((Math.abs(part) / whole) * 100);
  return pct + "%";
}

const SEVERITY_ORDER: Record<string, number> = { critical: 3, warning: 2, info: 1 };

export default async function FinancePage() {
  await requireUser();

  const accounts = getAccounts();
  const categories = getCategories();
  const transactionCount = getTransactionsCount();
  const budgets = getBudgetsForMonth();
  const settings = getFinanceSettings();

  const gettingStartedSteps = [
    {
      label: "Add an account",
      description: "A bank account, card, or loan — everything else is recorded against one.",
      href: "/finance/accounts",
      done: accounts.length > 0,
    },
    {
      label: "Add a category",
      description: "How income and expenses get grouped — e.g. Salary, Groceries, Rent.",
      href: "/finance/categories",
      done: categories.length > 0,
    },
    {
      label: "Log a transaction",
      description: "An income, expense, or transfer against an account and category.",
      href: "/finance/transactions",
      done: transactionCount > 0,
    },
    {
      label: "Set a budget",
      description: "A monthly limit for a category, checked against what you've actually spent.",
      href: "/finance/budgets",
      done: budgets.length > 0,
    },
  ];
  const showGettingStarted =
    !settings?.gettingStartedDismissed && gettingStartedSteps.some((s) => !s.done);

  const nw = getNetWorthByScope();
  const total = nw.scopes.total;
  const tree = getWealthTree(total.components, nw.asOf, nw.baseCurrency);

  const today = todayIso();
  const thisMonth = startOfMonth(today);
  const lastMonth = addMonths(thisMonth, -1);
  const attr = getWealthAttribution(lastMonth, thisMonth);
  const cashFlow = getCashFlowStatement(lastMonth, thisMonth);

  const insights = getInsights();

  const assetTotal = tree.categories.reduce((sum, c) => sum + c.valueMinor, 0);
  const cur = nw.baseCurrency;

  return (
    <>
      {showGettingStarted && <GettingStartedChecklist steps={gettingStartedSteps} />}

      <div className="mb-8">
        <p className="text-muted-foreground text-sm font-medium">Net worth</p>
        <p className="text-3xl font-bold tabular-nums tracking-tight">
          {fmt(tree.totalValueMinor, cur)}
        </p>
        <AttrLine attr={attr} currency={cur} />
      </div>

      <StatementTable tree={tree} assetTotal={assetTotal} currency={cur} />

      <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-3">
        <LiquidityPanel
          liquid={total.liquidityMinor.liquid}
          semiLiquid={total.liquidityMinor.semi_liquid}
          illiquid={total.liquidityMinor.illiquid}
          currency={cur}
        />
        <LastMonthPanel attr={attr} cashFlow={cashFlow} currency={cur} />
        <AttentionPanel insights={insights} />
      </div>
    </>
  );
}

function AttrLine({ attr, currency }: { attr: WealthAttribution; currency: string }) {
  const saved = attr.income.minor + attr.spending.minor + attr.tax.minor;
  const markets = attr.investmentGain.minor + attr.propertyGain.minor;
  const parts: string[] = [];
  if (attr.income.known && attr.spending.known) {
    parts.push("you saved " + fmt(saved, currency));
  }
  if (attr.investmentGain.known) {
    parts.push("markets " + (markets >= 0 ? "added " : "took ") + fmt(Math.abs(markets), currency));
  }
  if (parts.length === 0) return null;
  return <p className="text-muted-foreground mt-1 text-sm">Last month: {parts.join(" and ")}</p>;
}

function StatementTable({
  tree,
  assetTotal,
  currency,
}: {
  tree: WealthTree;
  assetTotal: number;
  currency: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-150 text-sm">
        <thead>
          <tr className="border-b text-muted-foreground">
            <th className="py-2 text-left text-xs font-normal" />
            <th className="py-2 text-right text-xs font-normal">Value</th>
            <th className="py-2 text-right text-xs font-normal">Invested</th>
            <th className="py-2 text-right text-xs font-normal">P&amp;L</th>
            <th className="py-2 text-right text-xs font-normal">XIRR</th>
            <th className="w-16 py-2 text-right text-xs font-normal">Share</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td colSpan={6} className="text-muted-foreground pb-1 pt-3 text-xs font-medium">
              You own
            </td>
          </tr>
          {tree.categories.map((cat) => (
            <CategoryRow key={cat.category} cat={cat} currency={currency} assetTotal={assetTotal} />
          ))}
          <tr className="border-t-2 font-medium">
            <td className="py-2">Total you own</td>
            <td className="py-2 text-right tabular-nums">{fmt(assetTotal, currency)}</td>
            <td className="py-2 text-right tabular-nums">
              {tree.totalInvestedMinor > 0 ? fmt(tree.totalInvestedMinor, currency) : "—"}
            </td>
            <td className={cn("py-2 text-right tabular-nums", plClass(tree.totalPlMinor))}>
              {tree.totalPlMinor !== 0 ? fmtSigned(tree.totalPlMinor, currency) : "—"}
            </td>
            <td className={cn("py-2 text-right tabular-nums", plClass(tree.totalXirr.rate))}>
              {formatPercent(tree.totalXirr.rate, 1)}
            </td>
            <td className="py-2 text-right tabular-nums">100%</td>
          </tr>

          {tree.liabilities && (
            <>
              <tr>
                <td colSpan={6} className="text-muted-foreground pb-1 pt-5 text-xs font-medium">
                  You owe
                </td>
              </tr>
              <tr className="border-b border-border/50">
                <td className="py-2">{tree.liabilities.label}</td>
                <td className="py-2 text-right tabular-nums text-red-600 dark:text-red-400">
                  {fmt(Math.abs(tree.liabilities.valueMinor), currency)}
                </td>
                <td className="py-2 text-right">—</td>
                <td className="py-2 text-right">—</td>
                <td className="py-2 text-right">—</td>
                <td className="py-2 text-right" />
              </tr>
            </>
          )}

          <tr className="border-t-2 font-semibold">
            <td className="py-2">Net worth</td>
            <td className="py-2 text-right tabular-nums">{fmt(tree.totalValueMinor, currency)}</td>
            <td colSpan={4} />
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function CategoryRow({
  cat,
  currency,
  assetTotal,
}: {
  cat: CategoryNode;
  currency: string;
  assetTotal: number;
}) {
  const share = sharePercent(cat.valueMinor, assetTotal);
  return (
    <tr className="border-b border-border/50">
      <td className="py-2">
        <Link
          href={`/finance/wealth/${HOME_CATEGORY_SLUGS[cat.category]}`}
          className="hover:text-foreground hover:underline"
        >
          {cat.label}
        </Link>
      </td>
      <td className="py-2 text-right tabular-nums">{fmt(cat.valueMinor, currency)}</td>
      <td className="py-2 text-right tabular-nums">
        {cat.investedMinor !== null ? fmt(cat.investedMinor, currency) : "—"}
      </td>
      <td className={cn("py-2 text-right tabular-nums", plClass(cat.plMinor))}>
        {cat.plMinor !== null ? fmtSigned(cat.plMinor, currency) : "—"}
      </td>
      <td className={cn("py-2 text-right tabular-nums", plClass(cat.xirr.rate))}>
        {formatPercent(cat.xirr.rate, 1)}
      </td>
      <td className="py-2 text-right">
        <span className="tabular-nums text-xs">{share}</span>
        {assetTotal > 0 && (
          <div className="bg-muted mt-0.5 h-1 overflow-hidden rounded-full">
            <div
              className="bg-foreground/20 h-full rounded-full"
              style={{ width: sharePercent(cat.valueMinor, assetTotal) }}
            />
          </div>
        )}
      </td>
    </tr>
  );
}

function LiquidityPanel({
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
    <div>
      <h3 className="mb-3 text-sm font-medium">How soon you can use it</h3>
      <dl className="space-y-2 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Liquid</dt>
          <dd className="tabular-nums">{fmt(liquid, currency)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Semi-liquid</dt>
          <dd className="tabular-nums">{fmt(semiLiquid, currency)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Illiquid</dt>
          <dd className="tabular-nums">{fmt(illiquid, currency)}</dd>
        </div>
      </dl>
    </div>
  );
}

function LastMonthPanel({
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
  const savingsRate = income > 0 ? (income - spent) / income : null;

  return (
    <div>
      <h3 className="mb-3 text-sm font-medium">Last month</h3>
      <dl className="space-y-2 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Income</dt>
          <dd className="tabular-nums">{fmt(income, currency)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Spent</dt>
          <dd className="tabular-nums">{fmt(spent, currency)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Invested</dt>
          <dd className="tabular-nums">{fmt(invested, currency)}</dd>
        </div>
        {loanRepaid > 0 && (
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Loan repaid</dt>
            <dd className="tabular-nums">{fmt(loanRepaid, currency)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Kept in bank</dt>
          <dd className={cn("tabular-nums", plClass(inBank))}>{fmtSigned(inBank, currency)}</dd>
        </div>
        {savingsRate !== null && (
          <div className="flex justify-between border-t pt-2">
            <dt className="text-muted-foreground font-medium">Savings rate</dt>
            <dd className="tabular-nums font-medium">{formatPercent(savingsRate, 0)}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}

function AttentionPanel({ insights }: { insights: Insight[] }) {
  const top = [...insights]
    .sort((a, b) => (SEVERITY_ORDER[b.severity] ?? 0) - (SEVERITY_ORDER[a.severity] ?? 0))
    .slice(0, 3);

  return (
    <div>
      <h3 className="mb-3 text-sm font-medium">Needs attention</h3>
      {top.length === 0 ? (
        <p className="text-muted-foreground text-sm">Nothing right now.</p>
      ) : (
        <ul className="space-y-2">
          {top.map((insight) => (
            <li key={insight.id} className="text-sm">
              <Link
                href={insight.link}
                className="hover:text-foreground text-muted-foreground hover:underline"
              >
                {insight.message}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
