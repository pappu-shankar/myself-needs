import { addMonths, startOfMonth, todayIso } from "@/lib/dates";
import { getSettings } from "../../db/queries/config/settings";
import { gettingStartedProgress, topInsights } from "../utility/overview";
import { getAccounts } from "./accounts";
import { getBudgetsForMonth } from "./budgets";
import { getCashFlowStatement } from "./cash-flow";
import { getCategories } from "./categories";
import { getGoalProgressList, getGoals } from "./goals";
import { getInsights } from "./insights/engine";
import { loadHoldingLedger } from "./ledger";
import { getNetWorthByScope } from "./net-worth-scopes";
import { getTransactionsCount } from "./transactions";
import { getWealthAttribution } from "./wealth-history";
import { getWealthTree } from "./wealth-overview";

const GOALS_SHOWN = 5;

/**
 * Everything the finance overview page shows, with the inputs its figures share
 * (holding ledger, accounts, budgets, goal progress, last month's cash flow)
 * loaded once and handed to each calculation.
 */
export function getFinanceOverview() {
  const thisMonth = startOfMonth(todayIso());
  const lastMonth = addMonths(thisMonth, -1);

  const ledger = loadHoldingLedger();
  const accounts = getAccounts();
  const budgets = getBudgetsForMonth();
  const goals = getGoals();
  const progress = getGoalProgressList(goals, ledger);
  const goalsWithProgress = goals.map((goal, i) => ({ goal, progress: progress[i] }));

  const netWorth = getNetWorthByScope(undefined, ledger);
  const total = netWorth.scopes.total;
  const tree = getWealthTree(total.components, netWorth.asOf, netWorth.baseCurrency, ledger);
  const cashFlow = getCashFlowStatement(lastMonth, thisMonth);
  const attribution = getWealthAttribution(lastMonth, thisMonth, "total", { ledger, cashFlow });
  const insights = getInsights({ ledger, accounts, budgets, goals: goalsWithProgress });

  return {
    baseCurrency: netWorth.baseCurrency,
    liquidityMinor: total.liquidityMinor,
    tree,
    assetTotalMinor: tree.categories.reduce((sum, c) => sum + c.valueMinor, 0),
    cashFlow,
    attribution,
    attention: topInsights(insights),
    goals: goalsWithProgress.slice(0, GOALS_SHOWN).map(({ goal, progress }) => ({
      id: goal.id,
      name: goal.name,
      priority: goal.priority,
      progress,
    })),
    gettingStarted: gettingStartedProgress({
      accountCount: accounts.length,
      categoryCount: getCategories().length,
      transactionCount: getTransactionsCount(),
      budgetCount: budgets.length,
      dismissed: getSettings()?.gettingStartedDismissed ?? false,
    }),
  };
}
