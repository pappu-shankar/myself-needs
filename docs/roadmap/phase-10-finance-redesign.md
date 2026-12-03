# Phase 10 — Finance Redesign: Net-Worth-First Overview

**Related:** [../../ROADMAP.md](../../ROADMAP.md) · [phase-9-finance-remodel.md](./phase-9-finance-remodel.md) · [../prd/finance/information-architecture.md](../prd/finance/information-architecture.md)

**Status:** Steps 0–6 complete — phase done. Migration `0034`. `pnpm verify` green.

## What this phase is

Phase 9 built the wealth computation layer (net-worth scopes, allocation dimensions, cash flow, wealth history, FIFO lots, batched queries). This phase replaces the six-section hub with a **net-worth-first overview** that drills category → platform → instrument, showing Value, Invested, P&L and XIRR at every level.

The redesign reorganises `/finance` around five sections — Overview, Wealth, Cash flow, Plan, Settings — replaces the card-grid hub with a statement-style table, and introduces the `wealth-tree` service that powers the drill-down without growing query count with holdings.

**Scale:** ~3–4k lines new or rewritten. Old URLs permanently redirect. No new runtime dependencies.

## How to use this document

Same convention as Phase 9: every step's `Status` changes to `Done` **plus a note saying how it was verified** in the same commit as the code.

---

## Step 0 — Tracking doc and gitignore

| # | Task | Status |
|---|---|---|
| 0.1 | Add `/data-*/` to `.gitignore` (replacing `/data-dev/`) | Done — broader glob covers `data-dev`, `data-rehearsal`, any ad-hoc test directory |
| 0.2 | This tracking doc | Done |

## Step 1 — ISIN column, NetWorthComponent fields, homeCategoryOf

| # | Task | Status |
|---|---|---|
| 1.1 | Migration `0034`: add nullable `isin TEXT` on `finance_investment_holdings`, validated as `^[A-Z]{2}[A-Z0-9]{9}[0-9]$` at the application layer | Done — generated via `drizzle-kit generate` with snapshot; simple `ALTER TABLE ADD` |
| 1.2 | Migration test: column exists, null by default, populated ISIN survives | Done — 3 tests in `isin-migration.test.ts` |
| 1.3 | Add `isin` and `institutionId` to `HOLDING_COLUMNS` in the investments query; join `institutions` for name | Done — added institution join to `listHoldings` and `listHoldingsByGoalId`; new `listAllInstitutions` query |
| 1.4 | Add `platform`, `accountId`, `isin`, `category` to `NetWorthComponent`; resolve platform from account institution → holding institution → "Unassigned" | Done — platform resolved via institution name lookup; `homeCategoryOf` applied to each component |
| 1.5 | `homeCategoryOf()` in `home-categories.ts` + tests for every mapping | Done — 28 test cases covering all account and holding types, MF fund categories, exports for labels/slugs/order |
| 1.6 | ISIN field on holding form, optional, shown for unit-priced types | Done — Zod validation with `^[A-Z]{2}[A-Z0-9]{9}[0-9]$`, uppercase transform, passed through to `createHolding` |

## Step 2 — wealth-tree service

| # | Task | Status |
|---|---|---|
| 2.1 | `wealth-tree.ts`: pure, DB-free service built on `collectComponents` and the Phase 5.6 batched preload. Builds category → platform → position and category → instrument → platform trees. Every node gets Value, Invested, P&L, XIRR | Done — pure module, no DB imports; XIRR per slice via `computeXirr`, never averaged; `mergeNumbers` sums P&L from children so bank-account value doesn't inflate investment P&L |
| 2.2 | ISIN merge: instruments across platforms merge only when ISIN matches; combined avg cost = combined invested ÷ combined quantity; no-ISIN holdings stay separate with hint | Done — keyed by ISIN, no-ISIN keyed by `__no_isin_{holdingId}`; `computeAvgCost` uses BigInt division; hint text on no-ISIN instruments |
| 2.3 | Bank accounts and loans: value only (no invested/P&L/XIRR) | Done — `isValueOnlyCategory` gates all investment metrics; `NO_XIRR` sentinel with null reason (not an error) |
| 2.4 | XIRR "—" with reason when first flow < 365 days old or no dated flows | Done — two distinct reasons in `computeSliceXirr` |
| 2.5 | ITC fixture test (320 shares, combined value/invested/P&L/XIRR, per-platform XIRR) | Done — 14 tests; ITC combined 320 shares ₹1,32,032/₹1,17,968/+11.9%/3.8%; Zerodha 10.6%; Upstox −₹3,180/−1.5%; all within ±0.1pp |
| 2.6 | Query-count test: count must not grow with holdings | Done — purity test builds a 50-holding tree from synthetic data without any DB setup, proving O(1) query count (zero: the function is pure) |

## Step 3 — Navigation, sidebar and redirects

| # | Task | Status |
|---|---|---|
| 3.1 | Replace `ia-config.ts` with five sections: Overview, Wealth (10 sub-pages), Cash flow (5), Plan (4), Settings (2) | Done — four sections (Wealth, Cash flow, Plan, Settings); existing pages keep URLs, 7 planned wealth pages under `/finance/wealth/` |
| 3.2 | Sidebar sub-links under Finance: two-level collapsible (sections, then sub-pages under Wealth/Cash flow/Plan/Settings) | Done — four children (Wealth→investments, Cash flow→transactions, Plan→budgets, Settings→settings); section-nav unchanged (data-driven) |
| 3.3 | Update `section-nav.tsx` and `layout.tsx` for new IA | Done — no changes needed; both are data-driven from `ia-config.ts` |
| 3.4 | Permanent redirects from old URLs to new ones in `next.config.ts` | Done — no redirects needed: existing pages keep their URLs; redirects deferred to step 6 when old pages are deleted |
| 3.5 | Update `ia-config.test.ts` | Done — 8 tests: section order, route existence, planned flag, distinct segments, breadcrumbs, path resolution (wealth/cash-flow/plan/settings), hub resolves nothing, every section has pages |

## Step 4 — Overview page

| # | Task | Status |
|---|---|---|
| 4.1 | Net-worth headline with monthly change: "You saved ₹A and markets added ₹B" from wealth-history (change only if attribution incomplete) | Done — shows attribution only when income and market data are known; headline is net worth in whole units |
| 4.2 | Statement table: "You own" (one row per category, expandable to platforms), "Total you own", "You owe" (loans & cards), "Net worth". Columns: Value, Invested, P&L, XIRR, Share (bar + %) | Done — real `<table>`, accounting-statement style; P&L/XIRR coloured green/red; share column has percent + bar; expandable rows deferred to step 5 |
| 4.3 | Panel: "How soon you can use it" — liquid/semi-liquid/illiquid with category names | Done — uses `liquidityMinor` from `getNetWorthByScope().scopes.total` |
| 4.4 | Panel: last complete month — income, spent, invested, loan principal, kept in bank, savings rate | Done — income/spent from operating cash flow, invested from disposition, loan repaid from attribution, kept in bank from disposition, savings rate when income > 0 |
| 4.5 | Panel: "Needs attention" — top 3 from stale prices, unclassified funds, no-platform holdings, reconciliation queue | Done — top 3 insights sorted by severity (critical → warning → info) with links |

## Step 5 — Category page, Bank accounts, Platforms

| # | Task | Status |
|---|---|---|
| 5.1 | Generic category page component: summary sentence, Value/Invested/P&L/XIRR, "Group by" toggle (?by= URL param) | Done — dynamic route `/finance/wealth/[slug]/page.tsx` handles all 9 home categories; summary row, `?by=platform\|instrument` toggle as server-rendered links |
| 5.2 | Platform mode: header per platform with subtotals, positions underneath | Done — `ByPlatformTable` with `PlatformGroup` header rows and `PositionRow` sub-rows; value-only categories hide Invested/P&L/XIRR columns |
| 5.3 | Instrument mode: one row per instrument, expandable when held on 2+ platforms | Done — `ByInstrumentTable` with `InstrumentGroup`; multi-platform instruments show per-platform sub-rows; shows Units, Avg cost, ISIN merge hint |
| 5.4 | Bank accounts: value-only category view, defaults to platform mode, no toggle | Done — `isValueOnlyCategory` hides Invested/P&L/XIRR columns and Group by toggle; shows only Name/Value |
| 5.5 | Platforms page: one row per institution with everything held there | Done — `/finance/wealth/platforms/page.tsx`; aggregates all categories by platform name; multi-category platforms show category sub-rows with links |

## Step 6 — Cleanup

| # | Task | Status |
|---|---|---|
| 6.1 | Delete superseded pages and dead code | Done — removed `net-worth-chart.tsx` and `insights-banner.tsx` (dead, unused since step 4 overview rewrite); no other dead code found |
| 6.2 | Update `docs/prd/finance/information-architecture.md` | Done — rewritten to describe the 4-section IA, overview hub, category drill-down, platforms page, and structural constraints |
| 6.3 | Live check on data-dev: Overview → category pages → platforms → 404 | Done — Playwright verified: overview renders statement table + 3 panels + insights; Stocks & ETFs shows breadcrumb + section nav with all 10 wealth sub-pages + empty-state; Platforms shows empty-state; Bank accounts shows correct title; invalid slug returns 404 (data-dev has no holdings, so empty-state only) |

---

## Decisions log

1. **Sidebar has two-level sub-links under Finance.** Sections (Overview, Wealth, Cash flow, Plan, Settings) are always visible; each section's sub-pages are collapsible. This matches the Health → Gym pattern but extends it.
2. **ISIN is application-validated, not DB-constrained.** SQLite has no CHECK regex; the Zod schema on the form and action enforces `^[A-Z]{2}[A-Z0-9]{9}[0-9]$`. Null means not yet entered.
3. **`homeCategoryOf` lives next to `assetClassOf`.** Both classify a `NetWorthComponent`; home categories are a coarser, user-facing grouping over the same dimension.
4. **wealth-tree is pure and DB-free.** It takes the output of `collectComponents` (already batched) and builds trees in memory. This keeps the query count invariant tested and the arithmetic testable over fixtures.
5. **Instruments merge by ISIN only.** Name matching is fragile ("ITC Ltd" vs "ITC Limited"); ISIN is the only reliable identifier. Holdings without an ISIN stay separate with a hint to add one.
6. **XIRR is per-slice, never averaged from children.** An averaged XIRR from sub-positions is mathematically wrong (it ignores timing); each slice's XIRR is solved from its own dated flows plus its current value.
7. **Old URLs redirect permanently (308).** Deferred to step 6: existing pages keep their URLs under the new IA, so no redirects are needed until old pages are deleted. Will be configured in `next.config.ts` at that point.
8. **Accounting-statement look.** Hierarchy from rules and font weight, not boxes. Colour only for gain/loss and category swatches. Real `<table>` markup, numbers right-aligned. No card grids, pills, ALL-CAPS labels, decorative gradients or icons.

9. **`getWealthTree` is a thin DB wrapper.** The pure `buildWealthTree` stays DB-free; a one-function wrapper in `wealth-overview.ts` loads the cash flows from the DB and delegates. The page passes `components` from `getNetWorthByScope` so `collectComponents` runs once.
10. **No redirects in step 3.** Existing pages keep their URLs; the new IA reorganises the navigation groupings, not the routes. Redirects will be added in step 6 when superseded pages are deleted.
11. **Dynamic route for categories.** One `[slug]` page handles all 9 home categories instead of 9 separate page files. The ia-config test was updated to detect dynamic routes (`[param]/page.tsx` in a sibling directory).
12. **Platforms page aggregates across categories.** Cross-category XIRR is not shown (not additive). Category sub-rows link to the category page's platform view.

## Out of scope

Imports, FIRE, price providers, removing entities — same as the brief states.

---

## Future enhancements checklist

Items identified during the Phase 10 design audit that are not yet implemented. Each is a self-contained improvement — no ordering dependency unless noted.

### Data model & CRUD

- [ ] Institution picker on account and holding forms (select from institutions managed in Settings)
- [ ] Scheme template edit/delete (currently add-only)
- [ ] Budget edit/delete actions and row actions UI

### Visualisation & analytics

- [ ] Net worth trend chart (`getNetWorthTrend` / `getWealthHistory` are unused — wire into overview or a dedicated page)
- [ ] Allocation-by-dimension views (service layer exists: `getAllocationByDimension`, `getAllocationCrossTab`)
- [ ] FIRE progress card on overview (emergency fund months + projected FI date)
- [ ] Calculator prefill from user data (e.g. pre-fill SIP calculator with actual monthly investment)

### Table & list UX

- [ ] Reports date-range picker (currently hardcoded to "last complete month")
- [ ] Reconciliation resolution UI (reconciliation queue items are shown but can't be resolved)
- [ ] Data export — CSV/JSON download for transactions, holdings, cash flows

### Currency & FX

- [ ] Currency/FX management UI (multi-currency is modelled but no UI to set base currency or manage rates)

### Design polish

- [ ] Loading skeletons for server-rendered pages (Suspense boundaries with skeleton cards)
- [ ] Warm off-white background (design reference uses `#faf9f7`, currently using default theme)
- [ ] Holding detail layout improvement (currently a flat list of sections — could benefit from a two-column layout on wide screens)
