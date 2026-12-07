import { TrendingUp, ArrowRightLeft, Target, Settings2, type LucideIcon } from "lucide-react";

/**
 * The finance information architecture, defined once.
 *
 * It imports nothing but icons, deliberately: the breadcrumb bar and the
 * section nav are `"use client"` components, and anything reachable from a
 * client component must not transitively reach `db/client.ts` — that drags the
 * native SQLite binding into the browser bundle. See AGENTS.md.
 *
 * The four sections are a navigation *under* `finance/`, not new top-level
 * tabs: the app sidebar is full, and the mobile tab bar has no room for more.
 * /finance itself is the Overview and is not a section.
 */

export interface FinancePage {
  href: string;
  title: string;
  description: string;
  planned?: boolean;
}

export interface FinanceSection {
  id: string;
  /** Where the app sidebar sends you for this section. */
  home: string;
  label: string;
  icon: LucideIcon;
  summary: string;
  pages: readonly FinancePage[];
}

export const FINANCE_HOME = "/finance";

export const FINANCE_SECTIONS: readonly FinanceSection[] = [
  {
    id: "wealth",
    home: "/finance/investments",
    label: "Wealth",
    icon: TrendingUp,
    summary: "Everything you own, what it is worth, and how it got there.",
    pages: [
      {
        href: "/finance/accounts",
        title: "Accounts",
        description: "Bank accounts, cards, loans, and other balances.",
      },
      {
        href: "/finance/investments",
        title: "Investments",
        description: "Holdings, prices, and scheme reference rates.",
      },
      {
        href: "/finance/insurance",
        title: "Insurance",
        description: "Life, health, term, and vehicle policies.",
      },
      {
        href: "/finance/wealth/stocks-etfs",
        title: "Stocks & ETFs",
        description: "Direct equity and ETF holdings by instrument.",
      },
      {
        href: "/finance/wealth/equity-mf",
        title: "Equity MF",
        description: "Equity mutual fund holdings by scheme.",
      },
      {
        href: "/finance/wealth/debt-mf",
        title: "Debt MF",
        description: "Debt mutual fund holdings by scheme.",
      },
      {
        href: "/finance/wealth/fixed-deposits",
        title: "Fixed deposits",
        description: "FD and RD holdings by maturity.",
      },
      {
        href: "/finance/wealth/gold",
        title: "Gold",
        description: "Gold and commodity holdings.",
      },
      {
        href: "/finance/wealth/ppf-epf-nps",
        title: "PPF/EPF/NPS",
        description: "Government scheme holdings.",
      },
      {
        href: "/finance/wealth/platforms",
        title: "Platforms",
        description: "Everything held at each institution.",
      },
    ],
  },
  {
    id: "cash-flow",
    home: "/finance/transactions",
    label: "Cash flow",
    icon: ArrowRightLeft,
    summary: "What comes in, what goes out, and where it went.",
    pages: [
      {
        href: "/finance/transactions",
        title: "Transactions",
        description: "Income, expenses, and transfers.",
      },
      {
        href: "/finance/categories",
        title: "Categories",
        description: "Income and expense categories.",
      },
      {
        href: "/finance/recurring",
        title: "Recurring",
        description: "Recurring rules and unconfirmed occurrences.",
      },
      {
        href: "/finance/import",
        title: "Import",
        description: "Upload CSV bank statements.",
      },
      {
        href: "/finance/reports",
        title: "Reports",
        description: "Spending, income, and net worth charts.",
      },
      {
        href: "/finance/debts",
        title: "Debts",
        description: "Credit cards and loans, with amortization.",
      },
    ],
  },
  {
    id: "plan",
    home: "/finance/budgets",
    label: "Plan",
    icon: Target,
    summary: "What the money is for, and how to keep more of it.",
    pages: [
      {
        href: "/finance/budgets",
        title: "Budgets",
        description: "Monthly spending limits by category.",
      },
      {
        href: "/finance/goals",
        title: "Goals",
        description: "Financial goals, funding, and progress.",
      },
      {
        href: "/finance/tax",
        title: "Tax",
        description: "Deductions, regime comparison, and capital gains.",
      },
      {
        href: "/finance/calculators",
        title: "Calculators",
        description: "SIP, lumpsum, CAGR, XIRR, IRR, inflation, EMI.",
      },
    ],
  },
  {
    id: "settings",
    home: "/finance/settings",
    label: "Settings",
    icon: Settings2,
    summary: "Tax policy, allocation targets, and module configuration.",
    pages: [
      {
        href: "/finance/settings",
        title: "Settings",
        description: "Tax policy, allocation targets, and insight thresholds.",
      },
      {
        href: "/finance/insights",
        title: "Insights",
        description: "Audits, advice, and compliance nudges.",
      },
    ],
  },
];

export const FINANCE_PAGES: readonly FinancePage[] = FINANCE_SECTIONS.flatMap((section) => [
  ...section.pages,
]);

export const FINANCE_BUILT_PAGES: readonly FinancePage[] = FINANCE_PAGES.filter((p) => !p.planned);

export const FINANCE_SEGMENT_LABELS: Record<string, string> = Object.fromEntries(
  FINANCE_PAGES.map((page) => [page.href.split("/").pop()!, page.title]),
);

export function sectionOfPath(pathname: string): FinanceSection | undefined {
  const match = [...FINANCE_PAGES]
    .filter((p) => pathname === p.href || pathname.startsWith(`${p.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
  if (!match) return undefined;
  return FINANCE_SECTIONS.find((s) => s.pages.some((p) => p.href === match.href));
}

export function pageOfPath(pathname: string): FinancePage | undefined {
  return [...FINANCE_PAGES]
    .filter((p) => pathname === p.href || pathname.startsWith(`${p.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
}
