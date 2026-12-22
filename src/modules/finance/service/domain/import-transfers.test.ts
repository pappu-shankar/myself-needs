// Statement rows that are really transfers between the user's own accounts.
import { beforeEach, afterEach, describe, it, expect } from "vitest";
import { setupTestDb, teardownTestDb } from "@/test/db";
import { parseStatement } from "../../importers/parse-csv";
import { getAccountBalanceMinorById, createAccount } from "./accounts";
import {
  createImportBatch,
  commitImportBatch,
  findDuplicateRows,
  suggestTransfers,
  type CommitCandidateInput,
} from "./import";
import { getTransactionsCount } from "./transactions";

beforeEach(setupTestDb);
afterEach(teardownTestDb);

const CURRENT = ["Date,Description,Debit,Credit", "15/03/2026,NEFT to Savings,5000.00,"].join("\n");
const SAVINGS = ["Date,Description,Debit,Credit", "15/03/2026,NEFT from Current,,5000.00"].join(
  "\n",
);

function accounts() {
  const current = createAccount({
    name: "Current",
    type: "checking",
    currency: "INR",
    openingBalanceMinor: 1_000_000,
  });
  const savings = createAccount({
    name: "Savings",
    type: "savings",
    currency: "INR",
    openingBalanceMinor: 200_000,
  });
  return { current: current.id, savings: savings.id };
}

function importFile(
  accountId: number,
  csv: string,
  transfer: { toAccountId: number; toAmountMinor?: number } | null,
  fileName = "file.csv",
) {
  const account = getAccountCurrency(accountId);
  const { id } = createImportBatch({
    accountId,
    fileName,
    fileType: "csv",
    institutionId: null,
    periodStart: null,
    periodEnd: null,
    parserUsed: null,
    totalRows: 1,
  });
  return {
    batchId: id,
    result: commitImportBatch({
      importBatchId: id,
      accountId,
      candidates: parseStatement(csv, account).candidates.map(
        (candidate): CommitCandidateInput => ({
          ...candidate,
          type: transfer ? "transfer" : candidate.signedAmountMinor < 0 ? "expense" : "income",
          categoryId: null,
          toAccountId: transfer?.toAccountId ?? null,
          toAmountMinor: transfer?.toAmountMinor ?? null,
        }),
      ),
    }),
  };
}

function getAccountCurrency(_id: number) {
  return "INR";
}

const balances = (a: { current: number; savings: number }) => [
  getAccountBalanceMinorById(a.current),
  getAccountBalanceMinorById(a.savings),
];

describe("committing a transfer", () => {
  it("creates one transfer for an outgoing row and moves both balances", () => {
    const a = accounts();
    const { result } = importFile(a.current, CURRENT, { toAccountId: a.savings });
    expect(result).toMatchObject({ committed: 1, skipped: 0, errors: [] });
    expect(getTransactionsCount()).toBe(1);
    expect(balances(a)).toEqual([500_000, 700_000]);
  });

  it("is recognised from either account, on every re-import, with no second leg", () => {
    const a = accounts();
    importFile(a.current, CURRENT, { toAccountId: a.savings });
    // Same file again.
    expect(importFile(a.current, CURRENT, { toAccountId: a.savings }).result).toMatchObject({
      committed: 0,
      skipped: 1,
    });
    // The counterpart's statement, marked as a transfer or not.
    expect(importFile(a.savings, SAVINGS, { toAccountId: a.current }).result).toMatchObject({
      committed: 0,
      skipped: 1,
    });
    expect(importFile(a.savings, SAVINGS, null).result).toMatchObject({ committed: 0, skipped: 1 });
    expect(getTransactionsCount()).toBe(1);
    expect(balances(a)).toEqual([500_000, 700_000]);
  });

  it("works the other way round: an incoming row makes the counterpart the source", () => {
    const a = accounts();
    expect(importFile(a.savings, SAVINGS, { toAccountId: a.current }).result.committed).toBe(1);
    expect(balances(a)).toEqual([500_000, 700_000]);
    // Now the outgoing side's statement adds nothing.
    expect(importFile(a.current, CURRENT, { toAccountId: a.savings }).result.skipped).toBe(1);
    expect(importFile(a.savings, SAVINGS, { toAccountId: a.current }).result.skipped).toBe(1);
    expect(getTransactionsCount()).toBe(1);
    expect(balances(a)).toEqual([500_000, 700_000]);
    expect(
      findDuplicateRows(a.current, [
        {
          date: "2026-03-15",
          description: "NEFT to Savings",
          signedAmountMinor: -500_000,
          externalRef: null,
          occurrenceIndex: 0,
        },
      ]),
    ).toEqual([0]);
  });

  it("keeps two identical transfers in one file", () => {
    const a = accounts();
    const csv = [CURRENT, "15/03/2026,NEFT to Savings,5000.00,"].join("\n");
    expect(importFile(a.current, csv, { toAccountId: a.savings }).result.committed).toBe(2);
    expect(importFile(a.current, csv, { toAccountId: a.savings }).result.skipped).toBe(2);
    expect(
      importFile(a.savings, [SAVINGS, "15/03/2026,NEFT from Current,,5000.00"].join("\n"), null)
        .result,
    ).toMatchObject({ committed: 0, skipped: 2 });
    expect(balances(a)).toEqual([0, 1_200_000]);
  });

  it("refuses the statement's own account and a missing counterpart", () => {
    const a = accounts();
    expect(importFile(a.current, CURRENT, { toAccountId: a.current }).result).toMatchObject({
      committed: 0,
      errors: [{ message: expect.stringContaining("different") }],
    });
    expect(importFile(a.current, CURRENT, { toAccountId: 9999 }).result.errors).toHaveLength(1);
    expect(getTransactionsCount()).toBe(0);
  });

  it("needs the amount on the other side across currencies, and records both legs", () => {
    const current = createAccount({ name: "Current", type: "checking", currency: "INR" });
    const usd = createAccount({ name: "Dollar", type: "savings", currency: "USD" });
    expect(importFile(current.id, CURRENT, { toAccountId: usd.id }).result.errors).toHaveLength(1);

    expect(
      importFile(current.id, CURRENT, { toAccountId: usd.id, toAmountMinor: 6000 }).result
        .committed,
    ).toBe(1);
    expect(getAccountBalanceMinorById(current.id)).toBe(-500_000);
    expect(getAccountBalanceMinorById(usd.id)).toBe(6000);

    // The dollar account's statement: +60.00 received.
    const usdCsv = ["Date,Description,Debit,Credit", "15/03/2026,Wire in,,60.00"].join("\n");
    const { id } = createImportBatch({
      accountId: usd.id,
      fileName: "usd.csv",
      fileType: "csv",
      institutionId: null,
      periodStart: null,
      periodEnd: null,
      parserUsed: null,
      totalRows: 1,
    });
    const rows = parseStatement(usdCsv, "USD").candidates;
    const again = commitImportBatch({
      importBatchId: id,
      accountId: usd.id,
      candidates: rows.map((r) => ({
        ...r,
        type: "income" as const,
        categoryId: null,
        toAccountId: null,
        toAmountMinor: null,
      })),
    });
    expect(again).toMatchObject({ committed: 0, skipped: 1 });
  });

  it("derives direction from the sign even if a client lies about it", () => {
    const a = accounts();
    // An incoming row marked as a transfer must not move money out of the statement account.
    importFile(a.savings, SAVINGS, { toAccountId: a.current });
    expect(getAccountBalanceMinorById(a.savings)).toBe(700_000);
  });
});

describe("transfer suggestions", () => {
  it("suggests both legs of a same-amount pair and names the only other account", () => {
    const a = accounts();
    const rows = [
      { date: "2026-03-15", signedAmountMinor: -500_000, description: "NEFT to Savings" },
      { date: "2026-03-15", signedAmountMinor: 500_000, description: "NEFT return" },
      { date: "2026-03-16", signedAmountMinor: -12_300, description: "Coffee" },
    ];
    const found = suggestTransfers(a.current, rows);
    expect(found.map((s) => s.index)).toEqual([0, 1]);
    expect(found.every((s) => s.accountId === a.savings)).toBe(true);
  });

  it("names no account when several others fit", () => {
    const a = accounts();
    createAccount({ name: "Wallet", type: "cash", currency: "INR" });
    const found = suggestTransfers(a.current, [
      { date: "2026-03-15", signedAmountMinor: -500_000, description: "IMPS 12345678901" },
      { date: "2026-03-15", signedAmountMinor: 500_000, description: "IMPS 12345678901" },
    ]);
    expect(found).toHaveLength(2);
    expect(found.every((s) => s.accountId === null)).toBe(true);
  });
});

describe("the import batch", () => {
  it("keeps the file name it was given", async () => {
    const a = accounts();
    const { batchId } = importFile(a.current, CURRENT, null, "statement-march.csv");
    const { getImportBatchById } = await import("../../db/queries/domain/import");
    expect(getImportBatchById(batchId)?.fileName).toBe("statement-march.csv");
  });
});
