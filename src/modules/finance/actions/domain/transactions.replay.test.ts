// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", async () => (await import("@/test/fake-next")).nextHeaders);
vi.mock("next/navigation", async () => (await import("@/test/fake-next")).nextNavigation);
vi.mock("next/cache", async () => (await import("@/test/fake-next")).nextCache);

import {
  asUser,
  form,
  setupAdmin,
  setupMultiUserEnv,
  teardownMultiUserEnv,
} from "@/test/multi-user";
import { IDEMPOTENCY_FIELD } from "@/modules/core/action/types";
import { createAccount } from "../../service/domain/accounts";
import { createCategory } from "../../service/domain/categories";
import { getTransactionsCount } from "../../service/domain/transactions";
import { addTransactionAction } from "./transactions";

const KEY_A = "6f1c2b0e-8a4d-4e1f-9b2c-3d4e5f6a7b8c";
const KEY_B = "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
let ids: { accountId: number; categoryId: number };

beforeEach(async () => {
  setupMultiUserEnv();
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  await setupAdmin("alice");
  ids = await asUser("alice", () => ({
    accountId: createAccount({ name: "Bank", type: "checking", currency: "INR" }).id,
    categoryId: createCategory({ name: "Food", type: "expense" }).id,
  }));
});

afterEach(() => {
  vi.restoreAllMocks();
  teardownMultiUserEnv();
});

function submission(key: string) {
  const data = form({
    type: "expense",
    accountId: String(ids.accountId),
    categoryId: String(ids.categoryId),
    amount: "120.50",
    date: "2026-12-01",
  });
  data.set(IDEMPOTENCY_FIELD, key);
  return data;
}

const count = () => asUser("alice", () => getTransactionsCount());

describe("Add transaction after a lost response (F-23)", () => {
  it("a retry with the same key saves one transaction", async () => {
    const first = await addTransactionAction({}, submission(KEY_A));
    const retry = await addTransactionAction({}, submission(KEY_A));
    expect(first).toEqual({ ok: true });
    expect(retry).toEqual(first);
    expect(await count()).toBe(1);
  });

  it("a new key is a new transaction", async () => {
    await addTransactionAction({}, submission(KEY_A));
    await addTransactionAction({}, submission(KEY_B));
    expect(await count()).toBe(2);
  });
});
