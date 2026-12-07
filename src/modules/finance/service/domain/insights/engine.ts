import { getFinanceSnapshot, type SnapshotInputs } from "./snapshot";
import { AUDITOR_RULES } from "./auditor";
import { ADVOCATE_RULES } from "./advocate";
import { COMPLIANCE_RULES } from "./compliance";
import { GOALS_AND_PORTFOLIO_RULES } from "./goals-and-portfolio";
import type { Insight, InsightRule } from "./types";
import { dismissInsight, listDismissedInsightIds } from "../../../db/queries/domain/insights";

const RULES: InsightRule[] = [
  ...AUDITOR_RULES,
  ...ADVOCATE_RULES,
  ...COMPLIANCE_RULES,
  ...GOALS_AND_PORTFOLIO_RULES,
];

const SEVERITY_ORDER: Record<Insight["severity"], number> = {
  critical: 0,
  action: 1,
  warning: 2,
  info: 3,
};

/** Runs every registered rule against one snapshot, drops dismissed instances, sorts most-severe first. */
export function getInsights(inputs?: SnapshotInputs): Insight[] {
  const snapshot = getFinanceSnapshot(inputs);
  const dismissed = listDismissedInsightIds();

  return RULES.flatMap((rule) => rule(snapshot))
    .filter((insight) => !dismissed.has(insight.id))
    .sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
}

export function dismissInsightById(id: string) {
  return dismissInsight(id);
}
