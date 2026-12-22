import { beforeEach, afterEach, describe, it, expect } from "vitest";
import { setupTestDb, teardownTestDb } from "@/test/db";
import { createAccount } from "./accounts";
import { archiveCategoryById, createCategory } from "./categories";
import { createImportBatch, commitImportBatch, findDuplicateRows } from "./import";
import { suggestCategories } from "./categorize";
import { upsertCategoryMapping } from "../../db/queries/domain/import";
import { getImportBatchById } from "../../db/queries/domain/import";
import type { CommitCandidateInput } from "./import";

beforeEach(setupTestDb);
afterEach(teardownTestDb);

// Helpers

function seedAccount() {
  return createAccount({ name: "HDFC Checking", type: "checking", currency: "INR" });
}

function seedExpenseCategory(name = "Food") {
  return createCategory({ name, type: "expense" });
}

function seedIncomeCategory(name = "Salary") {
  return createCategory({ name, type: "income" });
}

function makeCandidate(overrides: Partial<CommitCandidateInput> = {}): CommitCandidateInput {
  return {
    date: "2026-03-15",
    description: "Swiggy Order",
    signedAmountMinor: -35000,
    externalRef: null,
    occurrenceIndex: 0,
    type: "expense",
    categoryId: null,
    toAccountId: null,
    toAmountMinor: null,
    ...overrides,
  };
}

// createImportBatch

describe("createImportBatch", () => {
  it("creates a batch with status 'pending' and returns an id", () => {
    const account = seedAccount();

    const { id } = createImportBatch({
      accountId: account.id,
      fileName: "march-2026.csv",
      fileType: "csv",
      institutionId: null,
      periodStart: "2026-03-01",
      periodEnd: "2026-03-31",
      parserUsed: "hdfc-csv",
      totalRows: 42,
    });

    expect(id).toBeGreaterThan(0);

    const batch = getImportBatchById(id);
    expect(batch).not.toBeNull();
    expect(batch!.status).toBe("pending");
    expect(batch!.totalRows).toBe(42);
    expect(batch!.committedRows).toBe(0);
    expect(batch!.skippedRows).toBe(0);
  });

  it("throws when the account does not exist", () => {
    expect(() =>
      createImportBatch({
        accountId: 999,
        fileName: "missing.csv",
        fileType: "csv",
        institutionId: null,
        periodStart: null,
        periodEnd: null,
        parserUsed: null,
        totalRows: 10,
      }),
    ).toThrow(/account no longer exists/i);
  });
});

// commitImportBatch

describe("commitImportBatch", () => {
  it("commits candidates as transactions with correct provenance", () => {
    const account = seedAccount();
    const category = seedExpenseCategory();
    const { id: batchId } = createImportBatch({
      accountId: account.id,
      fileName: "test.csv",
      fileType: "csv",
      institutionId: null,
      periodStart: null,
      periodEnd: null,
      parserUsed: null,
      totalRows: 1,
    });

    const result = commitImportBatch({
      importBatchId: batchId,
      accountId: account.id,
      candidates: [makeCandidate({ categoryId: category.id })],
    });

    expect(result.committed).toBe(1);
    expect(result.skipped).toBe(0);
    expect(result.errors).toHaveLength(0);
  });

  it("sets the correct transaction type based on the candidate type", () => {
    const account = seedAccount();
    const expenseCat = seedExpenseCategory();
    const incomeCat = seedIncomeCategory();
    const { id: batchId } = createImportBatch({
      accountId: account.id,
      fileName: "test.csv",
      fileType: "csv",
      institutionId: null,
      periodStart: null,
      periodEnd: null,
      parserUsed: null,
      totalRows: 2,
    });

    const result = commitImportBatch({
      importBatchId: batchId,
      accountId: account.id,
      candidates: [
        makeCandidate({
          signedAmountMinor: -50000,
          description: "Expense Item",
          type: "expense",
          categoryId: expenseCat.id,
        }),
        makeCandidate({
          signedAmountMinor: 100000,
          description: "Salary Credit",
          type: "income",
          categoryId: incomeCat.id,
        }),
      ],
    });

    expect(result.committed).toBe(2);
    expect(result.skipped).toBe(0);
  });

  it("skips duplicates when the same dedup key is committed twice", () => {
    const account = seedAccount();
    const category = seedExpenseCategory();
    const { id: batchId } = createImportBatch({
      accountId: account.id,
      fileName: "test.csv",
      fileType: "csv",
      institutionId: null,
      periodStart: null,
      periodEnd: null,
      parserUsed: null,
      totalRows: 1,
    });

    const candidate = makeCandidate({ categoryId: category.id });

    // First commit
    const first = commitImportBatch({
      importBatchId: batchId,
      accountId: account.id,
      candidates: [candidate],
    });
    expect(first.committed).toBe(1);
    expect(first.skipped).toBe(0);

    // Second commit with same candidate — should be skipped as duplicate
    const second = commitImportBatch({
      importBatchId: batchId,
      accountId: account.id,
      candidates: [candidate],
    });
    expect(second.committed).toBe(0);
    expect(second.skipped).toBe(1);
  });

  it("returns committed and skipped counts", () => {
    const account = seedAccount();
    const category = seedExpenseCategory();
    const { id: batchId } = createImportBatch({
      accountId: account.id,
      fileName: "test.csv",
      fileType: "csv",
      institutionId: null,
      periodStart: null,
      periodEnd: null,
      parserUsed: null,
      totalRows: 3,
    });

    const candidates = [
      makeCandidate({
        description: "Item A",
        signedAmountMinor: -10000,
        categoryId: category.id,
      }),
      makeCandidate({
        description: "Item B",
        signedAmountMinor: -20000,
        categoryId: category.id,
      }),
    ];

    // Commit first batch
    commitImportBatch({
      importBatchId: batchId,
      accountId: account.id,
      candidates: [candidates[0]],
    });

    // Second batch includes one duplicate and one new
    const result = commitImportBatch({
      importBatchId: batchId,
      accountId: account.id,
      candidates,
    });

    expect(result.committed).toBe(1);
    expect(result.skipped).toBe(1);
  });

  it("updates batch counts after commit", () => {
    const account = seedAccount();
    const category = seedExpenseCategory();
    const { id: batchId } = createImportBatch({
      accountId: account.id,
      fileName: "test.csv",
      fileType: "csv",
      institutionId: null,
      periodStart: null,
      periodEnd: null,
      parserUsed: null,
      totalRows: 2,
    });

    commitImportBatch({
      importBatchId: batchId,
      accountId: account.id,
      candidates: [
        makeCandidate({
          description: "Food Order",
          signedAmountMinor: -25000,
          categoryId: category.id,
        }),
      ],
    });

    const batch = getImportBatchById(batchId);
    expect(batch).not.toBeNull();
    expect(batch!.committedRows).toBe(1);
    expect(batch!.status).toBe("committed");
  });

  it("skips zero-amount candidates with an error", () => {
    const account = seedAccount();
    const { id: batchId } = createImportBatch({
      accountId: account.id,
      fileName: "test.csv",
      fileType: "csv",
      institutionId: null,
      periodStart: null,
      periodEnd: null,
      parserUsed: null,
      totalRows: 1,
    });

    const result = commitImportBatch({
      importBatchId: batchId,
      accountId: account.id,
      candidates: [makeCandidate({ signedAmountMinor: 0, description: "Zero amount" })],
    });

    expect(result.committed).toBe(0);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0].message).toMatch(/zero/i);
  });

  it("rejects a row filed under an archived category with an error the user can act on", () => {
    const account = seedAccount();
    const food = seedExpenseCategory("Food");
    archiveCategoryById(food.id);
    const { id: batchId } = createImportBatch({
      accountId: account.id,
      fileName: "test.csv",
      fileType: "csv",
      institutionId: null,
      periodStart: null,
      periodEnd: null,
      parserUsed: null,
      totalRows: 1,
    });

    const result = commitImportBatch({
      importBatchId: batchId,
      accountId: account.id,
      candidates: [makeCandidate({ categoryId: food.id })],
    });

    expect(result.committed).toBe(0);
    expect(result.errors).toEqual([
      { rowIndex: 0, message: expect.stringMatching(/"Food" is archived/) },
    ]);
  });

  it("throws when the batch does not exist", () => {
    const account = seedAccount();
    expect(() =>
      commitImportBatch({
        importBatchId: 999,
        accountId: account.id,
        candidates: [],
      }),
    ).toThrow(/batch not found/i);
  });

  it("throws when the account does not exist", () => {
    const account = seedAccount();
    const { id: batchId } = createImportBatch({
      accountId: account.id,
      fileName: "test.csv",
      fileType: "csv",
      institutionId: null,
      periodStart: null,
      periodEnd: null,
      parserUsed: null,
      totalRows: 0,
    });

    expect(() =>
      commitImportBatch({
        importBatchId: batchId,
        accountId: 999,
        candidates: [],
      }),
    ).toThrow(/account no longer exists/i);
  });
});

// findDuplicateRows

describe("findDuplicateRows", () => {
  function commit(accountId: number, candidate: CommitCandidateInput) {
    const { id } = createImportBatch({
      accountId,
      fileName: "test.csv",
      fileType: "csv",
      institutionId: null,
      periodStart: null,
      periodEnd: null,
      parserUsed: null,
      totalRows: 1,
    });
    return commitImportBatch({ importBatchId: id, accountId, candidates: [candidate] });
  }

  it("flags only the copies the ledger already holds", () => {
    const account = seedAccount();
    commit(account.id, makeCandidate());

    const rows = [
      makeCandidate({ occurrenceIndex: 0 }),
      makeCandidate({ occurrenceIndex: 1 }),
      makeCandidate({ description: "New item" }),
    ];
    expect(findDuplicateRows(account.id, rows)).toEqual([0]);
  });

  it("refuses a batch that belongs to another account", () => {
    const first = seedAccount();
    const second = createAccount({ name: "Other", type: "checking", currency: "INR" });
    const { id } = createImportBatch({
      accountId: first.id,
      fileName: "test.csv",
      fileType: "csv",
      institutionId: null,
      periodStart: null,
      periodEnd: null,
      parserUsed: null,
      totalRows: 1,
    });

    expect(() =>
      commitImportBatch({ importBatchId: id, accountId: second.id, candidates: [makeCandidate()] }),
    ).toThrow(/different account/i);
  });
});

describe("commitImportBatch and payee rules", () => {
  function batchFor(accountId: number) {
    return createImportBatch({
      accountId,
      fileName: "rules.csv",
      fileType: "csv",
      institutionId: null,
      periodStart: null,
      periodEnd: null,
      parserUsed: null,
      totalRows: 1,
    }).id;
  }

  it("turns a committed row's category into a payee rule", () => {
    const account = seedAccount();
    const food = seedExpenseCategory("Food");
    commitImportBatch({
      importBatchId: batchFor(account.id),
      accountId: account.id,
      candidates: [makeCandidate({ description: "Swiggy Order", categoryId: food.id })],
    });
    const [rule] = suggestCategories([
      { normalizedDescription: "swiggy order", sign: "debit" },
    ]).values();
    expect(rule?.categoryId).toBe(food.id);
    expect(rule?.confidence).toBe(1.0);
  });

  it("does not turn an untouched model guess into a rule", () => {
    const account = seedAccount();
    const food = seedExpenseCategory("Food");
    const result = commitImportBatch({
      importBatchId: batchFor(account.id),
      accountId: account.id,
      candidates: [
        makeCandidate({ description: "Swiggy Order", categoryId: food.id, learnCategory: false }),
      ],
    });
    expect(result.committed).toBe(1);
    const [rule] = suggestCategories([
      { normalizedDescription: "swiggy order", sign: "debit" },
    ]).values();
    expect(rule?.confidence ?? 0).toBeLessThan(1.0);
  });
});

// suggestCategories (batch)

describe("suggestCategories", () => {
  it("returns an empty map for empty input", () => {
    const result = suggestCategories([]);
    expect(result.size).toBe(0);
  });

  it("returns suggestions for multiple items", () => {
    const food = seedExpenseCategory("Food");
    const transport = seedExpenseCategory("Transport");
    upsertCategoryMapping("swiggy", food.id);
    upsertCategoryMapping("uber", transport.id);

    const result = suggestCategories([
      { normalizedDescription: "swiggy", sign: "debit" },
      { normalizedDescription: "uber ride", sign: "debit" },
      { normalizedDescription: "unknown vendor", sign: "debit" },
    ]);

    // Index 0: exact match on "swiggy"
    expect(result.get(0)).not.toBeNull();
    expect(result.get(0)!.categoryId).toBe(food.id);
    expect(result.get(0)!.confidence).toBe(1.0);

    // Index 1: partial match on "uber"
    expect(result.get(1)).not.toBeNull();
    expect(result.get(1)!.categoryId).toBe(transport.id);
    expect(result.get(1)!.confidence).toBe(0.7);

    // Index 2: no match
    expect(result.get(2)).toBeNull();
  });

  it("suggests nothing when an exact match has the wrong category type", () => {
    const category = seedExpenseCategory("Food");
    upsertCategoryMapping("swiggy", category.id);

    const result = suggestCategories([
      { normalizedDescription: "swiggy", sign: "debit" },
      { normalizedDescription: "swiggy", sign: "credit" },
    ]);

    expect(result.get(0)?.categoryId).toBe(category.id);
    expect(result.get(1)).toBeNull();
  });

  it("handles empty and whitespace-only descriptions in the batch", () => {
    const result = suggestCategories([
      { normalizedDescription: "", sign: "debit" },
      { normalizedDescription: "   ", sign: "debit" },
    ]);
    expect(result.get(0)).toBeNull();
    expect(result.get(1)).toBeNull();
  });

  it("returns nothing when no mappings exist", () => {
    seedExpenseCategory("Food");
    const result = suggestCategories([{ normalizedDescription: "swiggy order", sign: "debit" }]);
    expect(result.get(0)).toBeNull();
  });

  it("matches an exact payee to the category of the right type for debits and credits", () => {
    const food = seedExpenseCategory("Food");
    const refunds = seedIncomeCategory("Refunds");
    upsertCategoryMapping("swiggy", food.id);
    upsertCategoryMapping("swiggy refund", refunds.id);

    const result = suggestCategories([
      { normalizedDescription: "swiggy", sign: "debit" },
      { normalizedDescription: "swiggy", sign: "credit" },
      { normalizedDescription: "swiggy refund", sign: "credit" },
      { normalizedDescription: "swiggy refund", sign: "debit" },
    ]);

    expect(result.get(0)).toEqual({
      categoryId: food.id,
      categoryName: "Food",
      categoryType: "expense",
      confidence: 1.0,
      source: "history",
    });
    expect(result.get(1)).toBeNull();
    expect(result.get(2)).toMatchObject({ categoryId: refunds.id, confidence: 1.0 });
    // An income payee on a debit suggests nothing rather than the wrong type.
    expect(result.get(3)).toBeNull();
  });

  it("respects the sign on a partial match too", () => {
    const food = seedExpenseCategory("Food");
    upsertCategoryMapping("swiggy", food.id);

    const result = suggestCategories([
      { normalizedDescription: "upi swiggy foods pvt ltd", sign: "debit" },
      { normalizedDescription: "upi swiggy foods pvt ltd", sign: "credit" },
    ]);

    expect(result.get(0)).toMatchObject({ categoryId: food.id, confidence: 0.7 });
    expect(result.get(1)).toBeNull();
  });

  it("never suggests an archived category", () => {
    const food = seedExpenseCategory("Food");
    upsertCategoryMapping("swiggy", food.id);
    archiveCategoryById(food.id);

    const result = suggestCategories([
      { normalizedDescription: "swiggy", sign: "debit" },
      { normalizedDescription: "upi swiggy foods pvt ltd", sign: "debit" },
    ]);

    expect(result.get(0)).toBeNull();
    expect(result.get(1)).toBeNull();
  });
});
