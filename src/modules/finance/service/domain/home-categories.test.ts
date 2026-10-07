import { describe, expect, it } from "vitest";
import { homeCategoryOf, type HomeCategory } from "./home-categories";

function component(kind: "account" | "holding", type: string, fundCategory: string | null = null) {
  return { kind, type, fundCategory };
}

describe("homeCategoryOf", () => {
  const cases: [string, ReturnType<typeof component>, HomeCategory][] = [
    // Bank accounts
    ["savings account", component("account", "savings"), "bank_accounts"],
    ["checking account", component("account", "checking"), "bank_accounts"],
    ["cash account", component("account", "cash"), "bank_accounts"],
    ["investment account", component("account", "investment"), "bank_accounts"],
    ["receivable account", component("account", "receivable"), "bank_accounts"],

    // Loans & cards
    ["credit card", component("account", "credit_card"), "loans_cards"],
    ["loan", component("account", "loan"), "loans_cards"],
    ["revolving credit", component("account", "revolving_credit"), "loans_cards"],

    // Stocks & ETFs
    ["domestic equity", component("holding", "equity"), "stocks_etfs"],
    ["international equity", component("holding", "intl_equity"), "stocks_etfs"],

    // Equity MF
    [
      "equity MF (equity category)",
      component("holding", "mutual_fund_domestic", "equity"),
      "equity_mf",
    ],
    [
      "equity MF (hybrid category)",
      component("holding", "mutual_fund_domestic", "hybrid"),
      "equity_mf",
    ],
    [
      "equity MF (other category)",
      component("holding", "mutual_fund_domestic", "other"),
      "equity_mf",
    ],
    ["equity MF (null category)", component("holding", "mutual_fund_domestic", null), "equity_mf"],
    ["intl MF (equity category)", component("holding", "mutual_fund_intl", "equity"), "equity_mf"],

    // Debt MF
    ["debt MF (debt category)", component("holding", "mutual_fund_domestic", "debt"), "debt_mf"],
    ["intl debt MF", component("holding", "mutual_fund_intl", "debt"), "debt_mf"],

    // MF → Gold
    ["commodity MF", component("holding", "mutual_fund_domestic", "commodity"), "gold"],

    // Fixed deposits
    ["FD", component("holding", "fd"), "fixed_deposits"],
    ["RD", component("holding", "rd"), "fixed_deposits"],

    // PPF/EPF/NPS
    ["govt scheme", component("holding", "govt_scheme"), "ppf_epf_nps"],

    // Gold
    ["gold holding", component("holding", "gold"), "gold"],

    // Other
    ["bond", component("holding", "bond"), "other"],
    ["chit fund", component("holding", "chit_fund"), "other"],
    ["other asset", component("holding", "other_asset"), "other"],
  ];

  it.each(cases)("%s → %s", (_label, input, expected) => {
    expect(homeCategoryOf(input)).toBe(expected);
  });
});
