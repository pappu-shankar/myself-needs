import { beforeEach, afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { countQueries, setupTestDb, teardownTestDb } from "@/test/db";
import { getDb } from "@/modules/core/db/client";
import { accounts } from "../../db/schema/domain/accounts";
import { goals } from "../../db/schema/domain/goals";
import { institutions } from "../../db/schema/domain/institutions";
import { createAccount } from "./accounts";
import { searchFinance } from "./search";

beforeEach(setupTestDb);
afterEach(teardownTestDb);

describe("finance search", () => {
  it("matches an account name", () => {
    const account = createAccount({ name: "HDFC Savings", type: "savings" });

    const results = searchFinance("hdfc");

    expect(results).toEqual([
      {
        type: "account",
        id: account.id,
        label: "HDFC Savings",
        subtitle: "savings",
        href: "/finance/accounts?q=HDFC+Savings",
      },
    ]);
  });

  it("returns an empty array when nothing matches", () => {
    createAccount({ name: "HDFC Savings", type: "savings" });

    expect(searchFinance("no such thing")).toEqual([]);
  });

  it("returns an empty array for an empty or whitespace-only query", () => {
    createAccount({ name: "HDFC Savings", type: "savings" });

    expect(searchFinance("")).toEqual([]);
    expect(searchFinance("   ")).toEqual([]);
  });

  it("caps results per table at 8", () => {
    for (let i = 0; i < 10; i++) {
      createAccount({ name: `Matching Account ${i}`, type: "checking" });
    }

    expect(searchFinance("Matching")).toHaveLength(8);
  });
});

describe("finance search coverage", () => {
  it("is case-insensitive and matches literal % and _ characters", () => {
    createAccount({ name: "Rent_100% fund", type: "savings" });
    createAccount({ name: "Rentx100 fund", type: "savings" });

    expect(searchFinance("RENT_100%")).toHaveLength(1);
  });

  it("flags archived accounts and links with status=all", () => {
    const account = createAccount({ name: "Old Savings", type: "savings" });
    getDb()
      .update(accounts)
      .set({ archivedAt: "2026-01-01" })
      .where(eq(accounts.id, account.id))
      .run();

    expect(searchFinance("old savings")).toEqual([
      expect.objectContaining({
        type: "account",
        subtitle: "Archived · savings",
        href: "/finance/accounts?q=Old+Savings&status=all",
      }),
    ]);
  });

  it("finds finance goals and institutions", () => {
    getDb().insert(goals).values({ name: "Emergency fund", targetAmountMinor: 100000 }).run();
    getDb().insert(institutions).values({ name: "Zerodha", kind: "broker" }).run();

    expect(searchFinance("emergency")).toEqual([
      expect.objectContaining({
        type: "finance_goal",
        label: "Emergency fund",
        href: "/finance/goals",
      }),
    ]);
    expect(searchFinance("zerodha")).toEqual([
      expect.objectContaining({ type: "institution", label: "Zerodha", href: "/finance/settings" }),
    ]);
  });

  it("caps goals at 8 and keeps the query count independent of row count", () => {
    const seed = (n: number) => {
      for (let i = 0; i < n; i++) {
        getDb()
          .insert(goals)
          .values({ name: `Matching goal ${i}`, targetAmountMinor: 1 })
          .run();
      }
    };
    seed(2);
    const few = countQueries(() => searchFinance("matching"));
    seed(20);
    let results: ReturnType<typeof searchFinance> = [];
    const many = countQueries(() => {
      results = searchFinance("matching");
    });

    expect(many).toBe(few);
    expect(results.filter((r) => r.type === "finance_goal")).toHaveLength(8);
  });
});
