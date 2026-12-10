import type { SearchResult } from "@/types/search";
import { formatMoney } from "@/lib/format";
import {
  searchAccounts,
  searchCategories,
  searchFinanceGoals,
  searchInstitutions,
  searchInsurancePolicies,
  searchInvestmentHoldings,
  searchRecurringRules,
  searchSchemeTemplates,
  searchTransactions,
} from "../../db/queries/domain/search";

/** Lists filter archived rows out by default, so an archived hit links with `status=all`. */
function listHref(path: string, name: string, archivedAt: string | null): string {
  const params = new URLSearchParams({ q: name });
  if (archivedAt) params.set("status", "all");
  return `${path}?${params}`;
}

function describe(subtitle: string | undefined, archivedAt: string | null): string | undefined {
  if (!archivedAt) return subtitle;
  return subtitle ? `Archived · ${subtitle}` : "Archived";
}

export function searchFinance(query: string): SearchResult[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const results: SearchResult[] = [];

  for (const account of searchAccounts(trimmed)) {
    results.push({
      type: "account",
      id: account.id,
      label: account.name,
      subtitle: describe(account.type, account.archivedAt),
      href: listHref("/finance/accounts", account.name, account.archivedAt),
    });
  }

  for (const category of searchCategories(trimmed)) {
    results.push({
      type: "category",
      id: category.id,
      label: category.name,
      subtitle: describe(category.type, category.archivedAt),
      href: listHref("/finance/categories", category.name, category.archivedAt),
    });
  }

  for (const transaction of searchTransactions(trimmed)) {
    results.push({
      type: "transaction",
      id: transaction.id,
      label: transaction.note ?? "",
      // Formatted with its own currency rather than a hardcoded ₹: the amount
      // is minor units, so printing it raw showed paise as rupees.
      subtitle: `${transaction.voidedAt ? "Voided · " : ""}${formatMoney({ minor: transaction.amountMinor, currency: transaction.currency })} · ${transaction.date}`,
      href: "/finance/transactions",
    });
  }

  for (const rule of searchRecurringRules(trimmed)) {
    results.push({
      type: "recurring_rule",
      id: rule.id,
      label: rule.note ?? "",
      subtitle: describe(
        `${rule.frequency} · ${formatMoney({ minor: rule.amountMinor, currency: rule.currency })}`,
        rule.archivedAt,
      ),
      href: listHref("/finance/recurring", rule.note ?? "", rule.archivedAt),
    });
  }

  const lowerQuery = trimmed.toLowerCase();
  for (const policy of searchInsurancePolicies(trimmed)) {
    const nameMatches = policy.name.toLowerCase().includes(lowerQuery);
    results.push({
      type: "insurance",
      id: policy.id,
      label: nameMatches ? policy.name : policy.provider,
      subtitle: describe(nameMatches ? policy.provider : policy.name, policy.archivedAt),
      href: listHref(
        "/finance/insurance",
        nameMatches ? policy.name : policy.provider,
        policy.archivedAt,
      ),
    });
  }

  for (const holding of searchInvestmentHoldings(trimmed)) {
    results.push({
      type: "holding",
      id: holding.id,
      label: holding.name,
      subtitle: describe(holding.type, holding.archivedAt),
      href: listHref("/finance/investments/holdings", holding.name, null),
    });
  }

  for (const template of searchSchemeTemplates(trimmed)) {
    results.push({
      type: "scheme_template",
      id: template.id,
      label: template.name,
      href: "/finance/investments/scheme-templates",
    });
  }

  for (const goal of searchFinanceGoals(trimmed)) {
    results.push({
      type: "finance_goal",
      id: goal.id,
      label: goal.name,
      subtitle: describe(goal.kind, goal.archivedAt),
      href: "/finance/goals",
    });
  }

  for (const institution of searchInstitutions(trimmed)) {
    results.push({
      type: "institution",
      id: institution.id,
      label: institution.name,
      subtitle: describe(institution.kind, institution.archivedAt),
      href: "/finance/settings",
    });
  }

  return results;
}
