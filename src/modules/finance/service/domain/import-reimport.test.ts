// Round trip from a real statement file: parse → commit → commit again.
import { beforeEach, afterEach, describe, it, expect } from "vitest";
import { setupTestDb, teardownTestDb } from "@/test/db";
import { parseStatement } from "../../importers/parse-csv";
import { createAccount } from "./accounts";
import { createImportBatch, commitImportBatch, listPossibleImportDuplicates } from "./import";
import {
  correctTransaction,
  createTransaction,
  getTransactionsCount,
  voidTransaction,
} from "./transactions";
import { listImportedTransactions } from "../../db/queries/domain/import";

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

  describe("after a row is corrected", () => {
    function setupImported() {
      const { id } = createAccount({ name: "Bank", type: "checking", currency: "INR" });
      importFile(id);
      const swiggy = listImportedTransactions().find((row) => row.note === "UPI-Swiggy Order");
      if (!swiggy) throw new Error("Swiggy row not imported");
      return { accountId: id, swiggy };
    }

    function correct(
      swiggy: ReturnType<typeof setupImported>["swiggy"],
      accountId: number,
      change: { amountMinor?: number; date?: string; note?: string },
    ) {
      return correctTransaction(
        swiggy.id,
        {
          type: "expense",
          accountId,
          toAccountId: null,
          categoryId: null,
          amountMinor: change.amountMinor ?? swiggy.amountMinor,
          currency: "INR",
          toAmountMinor: null,
          date: change.date ?? swiggy.date,
          note: change.note ?? swiggy.note,
        },
        "Fixing the import",
      );
    }

    it.each([
      ["amount", { amountMinor: 35500 }],
      ["date", { date: "2026-03-14" }],
      ["note", { note: "Swiggy dinner with friends" }],
      ["amount, date and note", { amountMinor: 1200, date: "2026-03-18", note: "Dinner" }],
    ])("does not add the original again after a corrected %s", (_what, change) => {
      const { accountId, swiggy } = setupImported();
      correct(swiggy, accountId, change);

      expect(importFile(accountId)).toMatchObject({ committed: 0, skipped: 4, errors: [] });
      expect(getTransactionsCount()).toBe(4);
    });

    it("follows a chain of corrections to its live row", () => {
      const { accountId, swiggy } = setupImported();
      const first = correct(swiggy, accountId, { amountMinor: 36000 });
      correctTransaction(
        first.replacement.id,
        { ...first.replacement, id: undefined, amountMinor: 37000, voidedAt: null },
        "Fixed again",
      );

      expect(importFile(accountId)).toMatchObject({ committed: 0, skipped: 4, errors: [] });
      expect(getTransactionsCount()).toBe(4);
    });

    it("counts a correction that kept the day and amount once, not twice", () => {
      const { accountId, swiggy } = setupImported();
      // Only the category changed: original and replacement share an identity.
      correct(swiggy, accountId, {});
      const csvTwice = parseStatement(CSV, "INR").candidates;
      const swiggyRow = csvTwice[0];
      const { id: batch } = createImportBatch({
        accountId,
        fileName: "twice.csv",
        fileType: "csv",
        institutionId: null,
        periodStart: null,
        periodEnd: null,
        parserUsed: null,
        totalRows: 2,
      });
      // A second, genuine Swiggy order of the same amount on the same day.
      const result = commitImportBatch({
        importBatchId: batch,
        accountId,
        candidates: [0, 1].map((occurrenceIndex) => ({
          ...swiggyRow,
          occurrenceIndex,
          type: "expense" as const,
          categoryId: null,
          toAccountId: null,
          toAmountMinor: null,
        })),
      });
      expect(result).toMatchObject({ committed: 1, skipped: 1 });
    });

    it("imports the row again when its correction was later voided", () => {
      const { accountId, swiggy } = setupImported();
      const { replacement } = correct(swiggy, accountId, { amountMinor: 36000 });
      voidTransaction(replacement.id, "Not mine after all");

      expect(importFile(accountId)).toMatchObject({ committed: 1, skipped: 3 });
    });
  });

  describe("corrections that must not hide a real row", () => {
    const bank = (name: string) => createAccount({ name, type: "checking", currency: "INR" }).id;

    /** Commits one statement's rows, each as the given type (and other account). */
    function commitRows(
      accountId: number,
      csv: string,
      as: { type: "income" | "expense" | "transfer"; toAccountId?: number },
    ) {
      const { id } = createImportBatch({
        accountId,
        fileName: "statement.csv",
        fileType: "csv",
        institutionId: null,
        periodStart: null,
        periodEnd: null,
        parserUsed: null,
        totalRows: 1,
      });
      return commitImportBatch({
        importBatchId: id,
        accountId,
        candidates: parseStatement(csv, "INR").candidates.map((candidate) => ({
          ...candidate,
          type: as.type,
          categoryId: null,
          toAccountId: as.toAccountId ?? null,
          toAmountMinor: null,
        })),
      });
    }

    const statement = (...rows: string[]) => ["Date,Description,Debit,Credit", ...rows].join("\n");

    it("does not hold a row on an account a corrected transfer was moved off", () => {
      const [a, b, c] = [bank("A"), bank("B"), bank("C")];
      commitRows(a, statement("20/03/2026,NEFT to savings,5000.00,"), {
        type: "transfer",
        toAccountId: b,
      });
      const original = listImportedTransactions()[0];
      // It went to C, not B.
      correctTransaction(
        original.id,
        {
          type: "transfer",
          accountId: a,
          toAccountId: c,
          categoryId: null,
          amountMinor: original.amountMinor,
          currency: "INR",
          toAmountMinor: null,
          date: original.date,
          note: original.note,
        },
        "Wrong account",
      );

      // B never received it, so a real deposit on B that day is new.
      expect(
        commitRows(b, statement("20/03/2026,Cash deposit,,5000.00"), { type: "income" }),
      ).toMatchObject({ committed: 1, skipped: 0 });
      // A's own statement still recognises the original row.
      expect(
        commitRows(a, statement("20/03/2026,NEFT to savings,5000.00,"), {
          type: "transfer",
          toAccountId: c,
        }),
      ).toMatchObject({ committed: 0, skipped: 1 });
    });

    it("ignores the typo in a hand-entered transfer that was corrected", () => {
      const [a, b] = [bank("A"), bank("B")];
      const typed = createTransaction({
        type: "transfer",
        accountId: a,
        toAccountId: b,
        categoryId: null,
        amountMinor: 500_000,
        currency: "INR",
        toAmountMinor: null,
        date: "2026-03-20",
        note: "To B",
      });
      correctTransaction(
        typed.id,
        {
          type: "transfer",
          accountId: a,
          toAccountId: b,
          categoryId: null,
          amountMinor: 50_000,
          currency: "INR",
          toAmountMinor: null,
          date: "2026-03-20",
          note: "To B",
        },
        "Typo",
      );

      expect(
        commitRows(b, statement("20/03/2026,Salary,,5000.00"), { type: "income" }),
      ).toMatchObject({ committed: 1, skipped: 0 });
    });

    it("lets an expense corrected into a transfer explain one row, not two", () => {
      const [a, b] = [bank("A"), bank("B")];
      commitRows(a, statement("20/03/2026,UPI-X,5000.00,"), { type: "expense" });
      const original = listImportedTransactions()[0];
      correctTransaction(
        original.id,
        {
          type: "transfer",
          accountId: a,
          toAccountId: b,
          categoryId: null,
          amountMinor: original.amountMinor,
          currency: "INR",
          toAmountMinor: null,
          date: original.date,
          note: "To savings",
        },
        "It was a transfer",
      );

      // A fuller statement for the same day: the original row and a cash withdrawal.
      expect(
        commitRows(a, statement("20/03/2026,UPI-X,5000.00,", "20/03/2026,ATM cash,5000.00,"), {
          type: "expense",
        }),
      ).toMatchObject({ committed: 1, skipped: 1 });
    });
  });
});
