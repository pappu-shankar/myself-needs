import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { setupTestDb, teardownTestDb } from "@/test/db";
import { upsertCategoryMapping } from "../../db/queries/domain/import";
import { createAccount } from "./accounts";
import { archiveCategoryById, createCategory } from "./categories";
import { correctTransaction, createTransaction, voidTransaction } from "./transactions";
import { suggestCategories } from "./categorize";

beforeEach(setupTestDb);
afterEach(teardownTestDb);

function setup() {
  const account = createAccount({ name: "Savings", type: "checking", currency: "INR" });
  const dining = createCategory({ name: "Dining", type: "expense" });
  const travel = createCategory({ name: "Travel", type: "expense" });
  const salary = createCategory({ name: "Salary", type: "income" });
  const file = (
    note: string,
    categoryId: number,
    times: number,
    type: "income" | "expense" = "expense",
  ) =>
    Array.from({ length: times }, (_, i) =>
      createTransaction({
        type,
        accountId: account.id,
        categoryId,
        amountMinor: 50_000,
        date: `2026-01-${String(1 + (i % 28)).padStart(2, "0")}`,
        note: `${note} ${100000 + i}`,
      }),
    );
  return { account, dining, travel, salary, file };
}

const debit = (normalizedDescription: string) => ({
  normalizedDescription,
  sign: "debit" as const,
});

describe("suggestCategories with the learned model", () => {
  it("fills a row no rule matched, marked as learned", () => {
    const { dining, travel, file } = setup();
    file("UPI/SWIGGY/okaxis", dining.id, 15);
    file("UPI/UBER RIDES/ybl", travel.id, 15);

    const s = suggestCategories([debit("swiggy/998877665544/okaxis")]).get(0);
    expect(s).toMatchObject({ categoryId: dining.id, source: "model" });
    expect(s!.confidence).toBeGreaterThanOrEqual(0.8);
    expect(s!.confidence).toBeLessThanOrEqual(0.95);
  });

  it("lets an exact payee rule win over the model", () => {
    const { dining, travel, file } = setup();
    file("UPI/SWIGGY/okaxis", dining.id, 15);
    file("UPI/UBER RIDES/ybl", travel.id, 15);
    upsertCategoryMapping("swiggy travel desk", travel.id);

    expect(suggestCategories([debit("swiggy travel desk")]).get(0)).toMatchObject({
      categoryId: travel.id,
      confidence: 1,
      source: "history",
    });
  });

  it("suggests nothing until there is enough history", () => {
    const { dining, travel, file } = setup();
    file("UPI/SWIGGY/okaxis", dining.id, 5);
    file("UPI/UBER RIDES/ybl", travel.id, 5);
    expect(suggestCategories([debit("swiggy 1234")]).get(0)).toBeNull();
  });

  it("suggests nothing for words it has never seen", () => {
    const { dining, travel, file } = setup();
    file("UPI/SWIGGY/okaxis", dining.id, 15);
    file("UPI/UBER RIDES/ybl", travel.id, 15);
    expect(suggestCategories([debit("zz unheard merchant")]).get(0)).toBeNull();
  });

  it("never suggests a category whose type contradicts the sign", () => {
    const { dining, salary, file } = setup();
    file("UPI/SWIGGY/okaxis", dining.id, 25);
    file("ACME SALARY", salary.id, 3, "income");
    const s = suggestCategories([{ normalizedDescription: "swiggy refund", sign: "credit" }]).get(
      0,
    );
    expect(s?.categoryId).not.toBe(dining.id);
  });

  it("forgets an archived category and learns from corrections and voids", () => {
    const { account, dining, travel, file } = setup();
    const swiggy = file("UPI/SWIGGY/okaxis", dining.id, 15);
    file("UPI/UBER RIDES/ybl", travel.id, 15);
    expect(suggestCategories([debit("swiggy 42")]).get(0)?.categoryId).toBe(dining.id);

    // Re-filed: every Swiggy row corrected to Travel. The cached model must notice.
    for (const row of swiggy) {
      correctTransaction(
        row.id,
        { ...row, id: undefined, categoryId: travel.id, accountId: account.id },
        "Work trips",
      );
    }
    expect(suggestCategories([debit("swiggy 42")]).get(0)?.categoryId).toBe(travel.id);

    archiveCategoryById(travel.id);
    expect(suggestCategories([debit("swiggy 42")]).get(0)).toBeNull();
  });

  it("drops voided rows from what it learned", () => {
    const { dining, travel, file } = setup();
    const swiggy = file("UPI/SWIGGY/okaxis", dining.id, 15);
    file("UPI/UBER RIDES/ybl", travel.id, 15);
    expect(suggestCategories([debit("swiggy 7")]).get(0)?.categoryId).toBe(dining.id);
    for (const row of swiggy) voidTransaction(row.id, "Duplicate import");
    expect(suggestCategories([debit("swiggy 7")]).get(0)).toBeNull();
  });

  it("never answers for another vault", () => {
    const { dining, travel, file } = setup();
    file("UPI/SWIGGY/okaxis", dining.id, 15);
    file("UPI/UBER RIDES/ybl", travel.id, 15);
    expect(suggestCategories([debit("swiggy 7")]).get(0)?.source).toBe("model");

    // A second vault with the same category ids but no history.
    setupTestDb();
    setup();
    expect(suggestCategories([debit("swiggy 7")]).get(0)).toBeNull();
  });
});
