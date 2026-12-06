import type { ImportCandidate } from "@/modules/finance/contracts";

export const CHUNK = 200;
export const PREVIEW_CHUNK = 500;
export const nf = new Intl.NumberFormat("en-IN");

export interface AccountOption {
  id: number;
  name: string;
  currency: string;
  institutionId: number | null;
}

export type Step = "upload" | "mapping" | "review" | "committing" | "done";

export interface CategorySuggestion {
  categoryId: number;
  categoryName: string;
  categoryType: "income" | "expense";
  confidence: number;
  source: string;
}

export interface CandidateRow extends ImportCandidate {
  accepted: boolean;
  type: "income" | "expense";
  categoryId: number | null;
  categorySuggestion: CategorySuggestion | null;
  isDuplicate: boolean;
}

export interface CommitTotals {
  committed: number;
  skipped: number;
  errors: Array<{ rowIndex: number; message: string }>;
}

export function toStatementRow(row: CandidateRow) {
  return {
    date: row.date,
    description: row.description,
    signedAmountMinor: row.signedAmountMinor,
    externalRef: row.externalRef,
  };
}
