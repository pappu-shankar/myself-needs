"use strict";

import type { FinanceSnapshot } from "./snapshot";
import type { Insight } from "./types";
import { formatPercent } from "@/lib/format";
import { daysBetween } from "@/lib/dates";

/**
 * Goal drift: a goal's funded fraction is behind what linear pace would need.
 *
 * A goal with 60% of its time elapsed but only 30% funded is drifting — the
 * gap will not close unless contributions increase, and that fact is worth
 * saying before the deadline, not after.
 */
export function goalDriftRule(snapshot: FinanceSnapshot): Insight[] {
  const insights: Insight[] = [];
  for (const { goal, progress } of snapshot.goals) {
    if (!goal.targetDate || goal.archivedAt) continue;
    if (progress.fundedFraction === null) continue;

    const totalDays = daysBetween(goal.createdAt.slice(0, 10), goal.targetDate);
    if (totalDays <= 0) continue;
    const elapsed = daysBetween(goal.createdAt.slice(0, 10), snapshot.today);
    if (elapsed <= 0) continue;

    const expectedFraction = Math.min(1, elapsed / totalDays);
    const drift = expectedFraction - progress.fundedFraction;
    const driftPercent = drift * 100;

    if (driftPercent >= snapshot.settings.goalDriftPercent) {
      insights.push({
        id: `goal-drift:${goal.id}:${Math.round(driftPercent)}`,
        category: "advocate",
        severity: "action",
        message: `"${goal.name}" is ${formatPercent(progress.fundedFraction ?? 0, 0)} funded with ${formatPercent(expectedFraction, 0)} of its time elapsed — ${Math.round(driftPercent)}pp behind pace.`,
        link: "/finance/goals",
      });
    }
  }
  return insights;
}

/**
 * Entity concentration: too much wealth held at a single institution.
 *
 * Platform risk is real — a frozen account at a broker that holds 80% of the
 * portfolio is an 80% loss of access. This rule fires when any single
 * institution (account or holding platform) holds more than the configured
 * threshold of total net worth.
 */
export function entityConcentrationRule(snapshot: FinanceSnapshot): Insight[] {
  const byInstitution = new Map<string, number>();
  let total = 0;

  // Holdings carry the resolved institution name from their join.
  for (const h of snapshot.holdings) {
    if (h.closed) continue;
    const name = h.institutionName ?? h.accountName ?? "Unassigned";
    byInstitution.set(name, (byInstitution.get(name) ?? 0) + h.currentValueMinor);
    total += h.currentValueMinor;
  }

  // Accounts without holdings: group by account name as a proxy for institution.
  for (const a of snapshot.accounts) {
    if (a.kind === "liability") continue;
    const name = a.name ?? "Unassigned";
    byInstitution.set(name, (byInstitution.get(name) ?? 0) + Math.abs(a.balanceMinor));
    total += Math.abs(a.balanceMinor);
  }

  if (total <= 0) return [];
  const threshold = snapshot.settings.concentrationPercent;

  const insights: Insight[] = [];
  for (const [name, value] of byInstitution) {
    const pct = (value / total) * 100;
    if (pct >= threshold) {
      insights.push({
        id: `entity-concentration:${name}:${Math.round(pct)}`,
        category: "advocate",
        severity: "warning",
        message: `${Math.round(pct)}% of your assets are held at "${name}" — consider diversifying across institutions.`,
        link: "/finance/wealth/platforms",
      });
    }
  }
  return insights;
}

/**
 * Stale FX rate: a currency used in the portfolio has no rate within the
 * configured staleness window, which means every aggregate that includes it
 * is silently incomplete or using an old rate.
 */
export function staleFxRateRule(snapshot: FinanceSnapshot): Insight[] {
  if (snapshot.fxRates.length === 0) return [];
  const baseCurrency = snapshot.baseCurrency;

  const currenciesInUse = new Set<string>();
  for (const a of snapshot.accounts) {
    if (a.currency !== baseCurrency) currenciesInUse.add(a.currency);
  }
  for (const h of snapshot.holdings) {
    if (h.currency !== baseCurrency) currenciesInUse.add(h.currency);
  }

  if (currenciesInUse.size === 0) return [];

  const insights: Insight[] = [];
  for (const currency of currenciesInUse) {
    const rate = snapshot.fxRates.find(
      (r) =>
        (r.base === currency && r.quote === baseCurrency) ||
        (r.base === baseCurrency && r.quote === currency),
    );

    if (!rate) {
      insights.push({
        id: `stale-fx:${currency}:missing`,
        category: "audit",
        severity: "warning",
        message: `No exchange rate for ${currency}/${baseCurrency} — totals that include ${currency} amounts are incomplete.`,
        link: "/finance/settings",
      });
      continue;
    }

    const daysSince = daysBetween(rate.date, snapshot.today);
    if (daysSince >= snapshot.settings.staleFxRateDays) {
      insights.push({
        id: `stale-fx:${currency}:${rate.date}`,
        category: "audit",
        severity: "info",
        message: `The ${currency}/${baseCurrency} rate is ${daysSince} days old (${rate.date}) — totals may be out of date.`,
        link: "/finance/settings",
      });
    }
  }
  return insights;
}

/**
 * Overdue goal: a goal's target date has passed and it is not fully funded.
 */
export function overdueGoalRule(snapshot: FinanceSnapshot): Insight[] {
  const insights: Insight[] = [];
  for (const { goal, progress } of snapshot.goals) {
    if (!goal.targetDate || goal.archivedAt) continue;
    if (goal.targetDate >= snapshot.today) continue;
    if (progress.fundedFraction !== null && progress.fundedFraction >= 1) continue;

    insights.push({
      id: `overdue-goal:${goal.id}`,
      category: "compliance",
      severity: "action",
      message: `"${goal.name}" target date (${goal.targetDate}) has passed at ${formatPercent(progress.fundedFraction ?? 0, 0)} funded — update the target or archive it.`,
      link: "/finance/goals",
    });
  }
  return insights;
}

/**
 * Unfunded essential goal: an essential-priority goal with no linked holdings
 * and no recurring contributions.
 */
export function unfundedEssentialGoalRule(snapshot: FinanceSnapshot): Insight[] {
  const insights: Insight[] = [];
  for (const { goal, progress } of snapshot.goals) {
    if (goal.archivedAt) continue;
    if (goal.priority !== "essential") continue;
    if (progress.fundedMinor > 0 || progress.contributedMonthlyMinor > 0) continue;

    insights.push({
      id: `unfunded-essential:${goal.id}`,
      category: "advocate",
      severity: "action",
      message: `"${goal.name}" is marked essential but has no linked investments or recurring contributions.`,
      link: "/finance/goals",
    });
  }
  return insights;
}

export const GOALS_AND_PORTFOLIO_RULES = [
  goalDriftRule,
  entityConcentrationRule,
  staleFxRateRule,
  overdueGoalRule,
  unfundedEssentialGoalRule,
];
