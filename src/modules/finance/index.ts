import "server-only";
/**
 * Public surface — the only thing other modules/app routes may import from
 * `finance`. NOTE: client components must import Server Actions from
 * `actions/**\/*.ts` directly, never through this barrel — see
 * docs/architecture/system-design.md.
 */
export {
  getAccounts,
  getDebtTermsByAccount,

  /** Per-currency subtotals, and the base-currency aggregate that carries the
   * rate it used. `getTotalBalance` is gone: it added a dollar balance to a
   * rupee one, which is the bug the currency column exists to prevent. */
  createAccount,
  /* Lifecycle: edit in place, archive rather than delete, and refuse a delete
   * that history references — see docs/prd/finance/provenance-lifecycle.md. */
} from "./service/domain/accounts";
export { getCategories, getCategoriesByType } from "./service/domain/categories";
export {
  getTransactionsPage,

  /** The void and its replacement together, read forward from the mistake to
   * the fix — the correction trail. */
} from "./service/domain/transactions";
export type { TransactionsCursor, TransactionRow } from "./db/queries/domain/transactions";
export { getBudgetsForMonth, type BudgetForMonth } from "./service/domain/budgets";
export {
  getRecurringRules,
  getDueWorklist,

  /* Pause and archive are different: pausing stops future due periods on a rule
   * still expected to resume, archiving retires the arrangement entirely. */
} from "./service/domain/recurring";
export { getInsurancePolicies, createInsurancePolicy } from "./service/domain/insurance";
export { getSchemeTemplates } from "./service/domain/scheme-templates";
export { getNetWorthTrend } from "./service/domain/net-worth";
export {
  /** The several net worths — "assets minus liabilities" is one sentence and
   * more than one number. See docs/prd/finance/net-worth.md. */
  getNetWorthByScope,
} from "./service/domain/net-worth-scopes";
export {
  /** Net worth over time, and what moved it. See
   * docs/prd/finance/wealth-history.md. */

  type WealthAttribution,
} from "./service/domain/wealth-history";
export { getWealthTree } from "./service/domain/wealth-overview";
export type {
  WealthTree,
  CategoryNode,
  PlatformNode,
  InstrumentNode,
  PositionNode,
} from "./service/domain/wealth-tree";
export {
  HOME_CATEGORY_SLUGS,
  HOME_CATEGORY_LABELS,
  isValueOnlyCategory,
  type HomeCategory,
} from "./service/domain/home-categories";
export { getGoals, getGoalProgress, type GoalProgress } from "./service/domain/goals";
export { getIncomeExpenseReport, getEmergencyFundMonths } from "./service/domain/reports";
export type { IncomeExpenseReport } from "./service/domain/reports";
export {
  /** Operating / investing / financing — the split that lets the app say what
   * was actually free to invest. See docs/prd/finance/cash-flow.md. */

  type CashFlowStatement,
} from "./service/domain/cash-flow";
export { getFinanceOverview } from "./service/domain/overview";
/** Computed on the server from the vault's own history; nothing leaves it. */
export { getUnusualSpending, type UnusualSpendingFlag } from "./service/domain/ml/unusual-spending";
export { getTimelineItems } from "./service/domain/timeline";
export { getHoldingHistories } from "./service/domain/ledger";
export { sharePercent, savingsRateOf, attributionHeadline } from "./service/utility/overview";
export { getCurrentAllocation, getAllocationReport } from "./service/domain/allocation";
export {} from /** Allocation along every axis, over the same components as net worth, so
 * the two reconcile. See docs/prd/finance/allocation.md. */

"./service/domain/allocation-dimensions";
export { getFinanceSettings } from "./service/config/allocation";
export {
  get80cUtilization,
  get80dUtilization,
  getCapitalGainsEstimate,
  getRegimeComparison,
  listTaxFiscalYears,
} from "./service/domain/tax";
export { getTaxPolicyView, listTaxPolicyYears } from "./service/config/tax";
export {
  currentFiscalYear,
  parseFiscalYearLabel,
  shiftFiscalYear,
  type FiscalYear,
} from "./service/utility/fiscal-year";
export { getInsights } from "./service/domain/insights/engine";
export { getInsightsSettingsView } from "./service/config/insights-settings";
export { searchFinance } from "./service/domain/search";
export { getInstitutions } from "./service/domain/institutions";
export type { Insight, InsightCategory } from "./service/domain/insights/types";
export {
  getHoldingsWithValue,
  getHoldingsByGoalId,
  getCashFlowsForHolding,
  getValuationsForHolding,
  getPortfolioXirrByCurrency,
  createHolding,
  createCashFlow,
  createValuation,
} from "./service/domain/investments";
export * from "./types";

/** Money aggregate shape and the provenance vocabulary, for the UI layer. A
 * converted total is only auditable if the view can read the basis it carries. */
export type { MoneyAggregate } from "./service/utility/aggregate";
export type { ConfidenceLevel } from "./db/schema/provenance";
export { listPossibleImportDuplicates } from "./service/domain/import";

export { STATUTORY_CURRENCY } from "./service/config/tax";

/** The vault's base currency and the supported codes, for forms outside finance. */
export { getBaseCurrency } from "./db/queries/config/settings";
export { CURRENCIES } from "./db/schema/currency";
/** Seven-day figures for the Today page's summary. */
export { getExpenseTotalsByWindow, getGoalContributions } from "./service/domain/weekly-digest";
