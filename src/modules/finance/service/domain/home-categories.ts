/**
 * Home-page category classification for the net-worth overview.
 *
 * A coarser grouping than asset class: the overview groups by what a user
 * recognises ("my stocks", "my mutual funds"), not by the risk dimension
 * ("equity exposure"). A gilt fund and an equity fund are both mutual funds
 * to the holder, but different asset classes to the allocator.
 *
 * Pure — no DB access. Takes the same `NetWorthComponent` shape that
 * `collectComponents` builds.
 */

export const HOME_CATEGORIES = [
  "bank_accounts",
  "stocks_etfs",
  "equity_mf",
  "debt_mf",
  "fixed_deposits",
  "gold",
  "ppf_epf_nps",
  "loans_cards",
  "other",
] as const;
export type HomeCategory = (typeof HOME_CATEGORIES)[number];

export const HOME_CATEGORY_LABELS: Record<HomeCategory, string> = {
  bank_accounts: "Bank accounts",
  stocks_etfs: "Stocks & ETFs",
  equity_mf: "Equity mutual funds",
  debt_mf: "Debt mutual funds",
  fixed_deposits: "Fixed deposits",
  gold: "Gold",
  ppf_epf_nps: "PPF/EPF/NPS",
  loans_cards: "Loans & cards",
  other: "Other",
};

export const HOME_CATEGORY_ORDER: readonly HomeCategory[] = [
  "bank_accounts",
  "stocks_etfs",
  "equity_mf",
  "debt_mf",
  "fixed_deposits",
  "gold",
  "ppf_epf_nps",
  "other",
];

export const HOME_CATEGORY_SLUGS: Record<HomeCategory, string> = {
  bank_accounts: "bank-accounts",
  stocks_etfs: "stocks-etfs",
  equity_mf: "equity-mf",
  debt_mf: "debt-mf",
  fixed_deposits: "fixed-deposits",
  gold: "gold",
  ppf_epf_nps: "ppf-epf-nps",
  loans_cards: "loans-cards",
  other: "other",
};

/** Account types that are bank accounts for overview purposes. */
const BANK_ACCOUNT_TYPES = new Set(["savings", "checking", "cash", "investment"]);
const LIABILITY_TYPES = new Set(["loan", "credit_card", "revolving_credit"]);

interface Classifiable {
  kind: "account" | "holding";
  type: string;
  fundCategory: string | null;
}

/**
 * Which overview category a component belongs to.
 *
 * - Bank accounts = savings/checking/cash/investment accounts
 * - Stocks & ETFs = equity, intl_equity
 * - Equity MF / Debt MF = mutual_fund_* split by fund_category
 *   (hybrid and other go to Equity; null shows as Equity MF too since the
 *   user's intent is usually equity when unclassified — but the actual
 *   `fundCategory` null reads as "Unclassified" in the allocation dimension)
 * - Fixed deposits = fd, rd
 * - PPF/EPF/NPS = govt_scheme
 * - Gold = gold
 * - Loans & cards = loan, credit_card, revolving_credit
 * - Other = bond, chit_fund, other_asset (shown only when non-empty)
 */
export function homeCategoryOf(c: Classifiable): HomeCategory {
  if (c.kind === "account") {
    if (LIABILITY_TYPES.has(c.type)) return "loans_cards";
    if (BANK_ACCOUNT_TYPES.has(c.type)) return "bank_accounts";
    // receivable and any future account types
    return "bank_accounts";
  }

  switch (c.type) {
    case "equity":
    case "intl_equity":
      return "stocks_etfs";

    case "mutual_fund_domestic":
    case "mutual_fund_intl":
      if (c.fundCategory === "debt") return "debt_mf";
      if (c.fundCategory === "commodity") return "gold";
      // equity, hybrid, other, null → Equity MF
      return "equity_mf";

    case "fd":
    case "rd":
      return "fixed_deposits";

    case "govt_scheme":
      return "ppf_epf_nps";

    case "gold":
      return "gold";

    case "bond":
    case "chit_fund":
    case "other_asset":
      return "other";

    default:
      return "other";
  }
}

/** Whether this category shows value only (no invested/P&L/XIRR). */
export function isValueOnlyCategory(category: HomeCategory): boolean {
  return category === "bank_accounts" || category === "loans_cards";
}
