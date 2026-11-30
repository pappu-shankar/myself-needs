// Round trip from a real statement file: parse → commit → commit again.
import { beforeEach, afterEach, describe, it, expect } from "vitest";
import { setupTestDb, teardownTestDb } from "@/test/db";
import { parseStatement } from "../../importers/parse-csv";
import { createAccount } from "./accounts";
import { createImportBatch, commitImportBatch, listPossibleImportDuplicates } from "./import";
import { getTransactionsCount } from "./transactions";

beforeEach(setupTestDb);
afterEach(teardownTestDb);

const CSV = [
  "Date,Description,Debit,Credit",
  "15/03/2026,UPI-Swiggy Order,350.00,",
  "16/03/2026,NEFT-Acme Salary,,1000.00",
  "17/03/2026,Metro Card,100.00,",
  "17/03/2026,Metro Card,100.00,",
].join("\n");

function importFile(accountId: number) {
  const { id } = createImportBatch({
    accountId,
    fileName: "march.csv",
    fileType: "csv",
    institutionId: null,
    periodStart: null,
    periodEnd: null,
    parserUsed: null,
    totalRows: 4,
  });
  return commitImportBatch({
    importBatchId: id,
    accountId,
    candidates: parseStatement(CSV, "INR").candidates.map((candidate) => ({
      ...candidate,
      type: candidate.signedAmountMinor < 0 ? ("expense" as const) : ("income" as const),
      categoryId: null,
      toAccountId: null,
      toAmountMinor: null,
    })),
  });
}

describe("re-importing a statement", () => {
  it("adds nothing the second time, and keeps both of two identical rows", () => {
    const { id } = createAccount({ name: "Bank", type: "checking", currency: "INR" });

    expect(importFile(id)).toMatchObject({ committed: 4, skipped: 0, errors: [] });
    expect(importFile(id)).toMatchObject({ committed: 0, skipped: 4, errors: [] });
    expect(getTransactionsCount()).toBe(4);
    // The two metro rides share one batch, so they are not reported.
    expect(listPossibleImportDuplicates()).toEqual([]);
  });
});
