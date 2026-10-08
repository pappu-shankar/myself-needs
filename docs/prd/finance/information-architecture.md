# Information Architecture

**Related:** [net-worth.md](./net-worth.md) · [cash-flow.md](./cash-flow.md) · [wealth-history.md](./wealth-history.md) · [goals.md](./goals.md) · [tax-planning.md](./tax-planning.md) · [alerts.md](./alerts.md) · [risk.md](./risk.md)

Finance is organised into four sections beneath a **net-worth overview hub**.

| Section | Pages |
|---|---|
| **Wealth** | Accounts · Investments · Insurance · Stocks & ETFs · Equity MF · Debt MF · Fixed deposits · Gold · PPF/EPF/NPS · Platforms |
| **Cash flow** | Transactions · Categories · Recurring · Reports · Debts |
| **Plan** | Budgets · Goals · Tax · Calculators |
| **Settings** | Settings · Insights |

The overview (`/finance`) is not a section — it is the landing page for the entire module.

## Overview — the net-worth hub

The overview answers: **"what is my net worth, how did it change, and what needs attention?"**

It shows:
- **Net worth headline** with a one-line attribution ("you saved ₹X and markets added ₹Y").
- **Statement table** — "You own" (one row per home category: Bank accounts, Stocks & ETFs, …), "Total you own", "You owe" (loans & cards), "Net worth". Columns: Value, Invested, P&L, XIRR, Share (% + bar).
- **Three panels:** liquidity breakdown (liquid / semi-liquid / illiquid), last month's income–spending–investing summary with savings rate, and top-3 insights by severity.

Category rows link to `/finance/wealth/<slug>` for drill-down.

## Category drill-down (`/finance/wealth/<slug>`)

Each home category (bank-accounts, stocks-etfs, equity-mf, debt-mf, fixed-deposits, gold, ppf-epf-nps, loans-cards, other) has a detail page served by a single dynamic route.

- **Summary row:** Value, Invested, P&L, XIRR (hidden for value-only categories like bank accounts and loans).
- **Group by toggle** (`?by=instrument` or `?by=platform`): server-rendered links, no client state. Investment categories default to instrument; value-only categories force platform mode with no toggle.
- **Instrument view:** one row per instrument (merged by ISIN across platforms), expandable sub-rows when held on 2+ platforms. Shows Units, Avg cost, Value, P&L, XIRR.
- **Platform view:** one header row per platform with subtotals, position rows underneath.

## Platforms page (`/finance/wealth/platforms`)

Aggregates all categories by platform (institution). One row per platform, sorted by absolute value. Multi-category platforms expand into sub-rows linking to each category's platform view.

## Structural constraints

**Nested inside finance, not new top-level tabs.** The app-level sidebar is full; the mobile tab bar has no room for more. The four sections are a section navigation under `finance/`, with a finance layout.

**Defined once, in `ia-config.ts`.** One config drives the section nav, breadcrumbs, and route resolution. A page is added in one place. The config imports nothing but icons to stay safe for client components.

**Category classification is `homeCategoryOf`.** A pure function in `home-categories.ts` that maps `NetWorthComponent` (account or holding) to one of 9 home categories. The grouping is what a user recognises ("my stocks", "my mutual funds"), not the risk dimension ("equity exposure").
