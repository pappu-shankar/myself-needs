// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", async () => (await import("@/test/fake-next")).nextHeaders);
vi.mock("next/navigation", async () => (await import("@/test/fake-next")).nextNavigation);
vi.mock("next/cache", async () => (await import("@/test/fake-next")).nextCache);

import { switchBrowser } from "@/test/fake-next";
import {
  asUser,
  form,
  inviteAndJoin,
  setupAdmin,
  setupMultiUserEnv,
  teardownMultiUserEnv,
} from "@/test/multi-user";
import { VIEWER_READ_ONLY_MESSAGE } from "@/modules/core/action/define-action";
import {
  createSpaceAction,
  inviteMemberAction,
  switchVaultAction,
} from "@/modules/core/spaces/actions";
import { addAccountAction } from "@/modules/finance/actions/domain/accounts";
import { addCategoryAction } from "@/modules/finance/actions/domain/categories";
import { addTransactionAction } from "@/modules/finance/actions/domain/transactions";
import { getAccounts } from "@/modules/finance";
import { getTransactionsCount } from "@/modules/finance/service/domain/transactions";
import { getMetrics } from "@/modules/health";
import { upsertReadinessCheckinAction } from "@/modules/health/actions/gym/readiness";
import { addMetricAction } from "@/modules/health/actions/metrics";
import { addGoalAction, updateGoalProgressAction } from "@/modules/plans/actions/goals";
import { getGoals } from "@/modules/plans";
import { quickCaptureOptionsAction } from "./options-action";

beforeEach(() => {
  setupMultiUserEnv();
  vi.spyOn(console, "info").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  teardownMultiUserEnv();
});

const ALL = ["expense", "metric", "checkin", "goal"] as const;

async function seed() {
  await setupAdmin("alice");
  await addAccountAction({}, form({ name: "HDFC", type: "checking", openingBalance: "1000" }));
  await addCategoryAction({}, form({ name: "Groceries", type: "expense" }));
  await addCategoryAction({}, form({ name: "Salary", type: "income" }));
  await addGoalAction({}, form({ name: "Run 5k", type: "other", priority: "important" }));
  await addGoalAction({}, form({ name: "House", type: "financial", priority: "must_have" }));
}

describe("quick capture options", () => {
  it("lists the pickers lazily: accounts, income and expense categories, hand-tracked goals, metric types", async () => {
    await seed();
    const options = await quickCaptureOptionsAction([...ALL]);
    expect(options.accounts).toMatchObject([{ name: "HDFC", currency: "INR" }]);
    expect(options.categories).toMatchObject([
      { name: "Groceries", type: "expense" },
      { name: "Salary", type: "income" },
    ]);
    expect(options.goals).toMatchObject([{ name: "Run 5k", progressPercent: 0 }]);
    expect(options.metricTypes.map((m) => m.value)).toEqual([
      "weight",
      "sleep_hours",
      "exercise_minutes",
      "custom",
    ]);
    expect(options.metricTypes[0]).toMatchObject({ label: "Weight", unit: "kg" });
  });

  it("loads only the tabs asked for", async () => {
    await seed();
    const options = await quickCaptureOptionsAction(["goal"]);
    expect(options.accounts).toEqual([]);
    expect(options.categories).toEqual([]);
    expect(options.metricTypes).toEqual([]);
    expect(options.goals).toHaveLength(1);
  });

  it("is readable by a space viewer, from that space's vault", async () => {
    const admin = await setupAdmin("alice");
    await inviteAndJoin(admin, "bob");
    switchBrowser("alice");
    const { data } = await createSpaceAction({}, form({ name: "Household" }));
    await addAccountAction({}, form({ name: "Personal", type: "cash", openingBalance: "" }));
    await inviteMemberAction({}, form({ spaceId: data!.id, username: "bob", role: "viewer" }));
    switchBrowser("bob");
    await switchVaultAction({ kind: "space", id: data!.id });
    expect((await quickCaptureOptionsAction(["expense"])).accounts).toEqual([]);
  });
});

describe("quick capture forms use the existing actions", () => {
  it("logs an expense in the account's minor units", async () => {
    await seed();
    const options = await quickCaptureOptionsAction(["expense"]);
    const state = await addTransactionAction(
      {},
      form({
        type: "expense",
        date: "2026-12-07",
        amount: "450.50",
        accountId: String(options.accounts[0].id),
        categoryId: String(options.categories[0].id),
        note: "",
      }),
    );
    expect(state).toEqual({ ok: true });
    expect(await asUser("alice", () => getTransactionsCount())).toBe(1);
    expect(await asUser("alice", () => getAccounts().map((a) => a.balanceMinor))).toEqual([
      100_000 - 45_050,
    ]);
  });

  it("refuses a blank amount", async () => {
    await seed();
    const options = await quickCaptureOptionsAction(["expense"]);
    const state = await addTransactionAction(
      {},
      form({
        type: "expense",
        date: "2026-12-07",
        amount: "",
        accountId: String(options.accounts[0].id),
        categoryId: String(options.categories[0].id),
      }),
    );
    expect(state.ok).toBeUndefined();
    expect(state.fieldErrors?.amount).toBeTruthy();
  });

  it("logs a metric with its default unit and refuses a missing date", async () => {
    await seed();
    expect(
      await addMetricAction(
        {},
        form({ type: "weight", date: "2026-12-07", value: "72.4", note: "" }),
      ),
    ).toEqual({ ok: true });
    expect(await asUser("alice", () => getMetrics())).toMatchObject([
      { label: "Weight", value: 72.4, unit: "kg" },
    ]);
    expect((await addMetricAction({}, form({ type: "weight", date: "", value: "1" }))).error).toBe(
      "Date is required",
    );
  });

  it("saves a check-in and rejects an out-of-range rating", async () => {
    await seed();
    const ratings = { sleepQuality: "4", energy: "3", soreness: "2", stress: "2", motivation: "5" };
    expect(
      await upsertReadinessCheckinAction({}, form({ date: "2026-12-07", ...ratings, note: "" })),
    ).toEqual({ ok: true });
    const bad = await upsertReadinessCheckinAction(
      {},
      form({ date: "2026-12-07", ...ratings, energy: "9" }),
    );
    expect(bad.error).toBe("Pick 1–5");
  });

  it("updates goal progress and refuses 150%", async () => {
    await seed();
    const [{ id }] = (await quickCaptureOptionsAction(["goal"])).goals;
    expect(
      await updateGoalProgressAction({}, form({ id: String(id), progressPercent: "60" })),
    ).toEqual({
      ok: true,
    });
    expect(
      (await asUser("alice", () => getGoals())).find((g) => g.id === id)?.progressPercent,
    ).toBe(60);
    expect(
      (await updateGoalProgressAction({}, form({ id: String(id), progressPercent: "150" }))).ok,
    ).toBeUndefined();
  });

  it("refuses a viewer's writes", async () => {
    const admin = await setupAdmin("alice");
    await inviteAndJoin(admin, "bob");
    switchBrowser("alice");
    const { data } = await createSpaceAction({}, form({ name: "Household" }));
    await inviteMemberAction({}, form({ spaceId: data!.id, username: "bob", role: "viewer" }));
    switchBrowser("bob");
    await switchVaultAction({ kind: "space", id: data!.id });
    const state = await addMetricAction(
      {},
      form({ type: "weight", date: "2026-12-07", value: "70" }),
    );
    expect(state.error).toBe(VIEWER_READ_ONLY_MESSAGE);
  });
});
