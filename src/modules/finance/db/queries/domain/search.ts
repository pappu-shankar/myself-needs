import { or } from "drizzle-orm";
import { getDb } from "@/modules/core/db/client";
import { containsText, SEARCH_RESULT_LIMIT } from "@/lib/search-like";
import { accounts } from "../../schema/domain/accounts";
import { categories } from "../../schema/domain/categories";
import { transactions } from "../../schema/domain/transactions";
import { recurringRules } from "../../schema/domain/recurring-rules";
import { insurancePolicies } from "../../schema/domain/insurance-policies";
import { investmentHoldings } from "../../schema/domain/investment-holdings";
import { schemeTemplates } from "../../schema/domain/scheme-templates";
import { goals } from "../../schema/domain/goals";
import { institutions } from "../../schema/domain/institutions";

export function searchAccounts(query: string) {
  return getDb()
    .select()
    .from(accounts)
    .where(containsText(accounts.name, query))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

export function searchCategories(query: string) {
  return getDb()
    .select()
    .from(categories)
    .where(containsText(categories.name, query))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

export function searchTransactions(query: string) {
  return getDb()
    .select()
    .from(transactions)
    .where(containsText(transactions.note, query))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

export function searchRecurringRules(query: string) {
  return getDb()
    .select()
    .from(recurringRules)
    .where(containsText(recurringRules.note, query))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

export function searchInsurancePolicies(query: string) {
  return getDb()
    .select()
    .from(insurancePolicies)
    .where(
      or(
        containsText(insurancePolicies.name, query),
        containsText(insurancePolicies.provider, query),
      ),
    )
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

export function searchInvestmentHoldings(query: string) {
  return getDb()
    .select()
    .from(investmentHoldings)
    .where(containsText(investmentHoldings.name, query))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

export function searchSchemeTemplates(query: string) {
  return getDb()
    .select()
    .from(schemeTemplates)
    .where(containsText(schemeTemplates.name, query))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

export function searchFinanceGoals(query: string) {
  return getDb()
    .select()
    .from(goals)
    .where(or(containsText(goals.name, query), containsText(goals.notes, query)))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

export function searchInstitutions(query: string) {
  return getDb()
    .select()
    .from(institutions)
    .where(containsText(institutions.name, query))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}
