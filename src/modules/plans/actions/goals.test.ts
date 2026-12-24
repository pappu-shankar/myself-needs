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
import { getGoals } from "../service/goals";
import { addGoalAction, updateGoalProgressAction } from "./goals";

beforeEach(() => {
  setupMultiUserEnv();
  vi.spyOn(console, "info").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  teardownMultiUserEnv();
});

/** Leaves "bob" looking at alice's space as a viewer. */
async function joinAsViewer() {
  const admin = await setupAdmin("alice");
  await inviteAndJoin(admin, "bob");
  switchBrowser("alice");
  const { data } = await createSpaceAction({}, form({ name: "Household" }));
  await inviteMemberAction({}, form({ spaceId: data!.id, username: "bob", role: "viewer" }));
  switchBrowser("bob");
  await switchVaultAction({ kind: "space", id: data!.id });
}

const goal = { name: "Buy a house", type: "financial", priority: "must_have" };

describe("plans actions", () => {
  it("stores blank optional fields as null and the amount in minor units", async () => {
    await setupAdmin("alice");

    const state = await addGoalAction(
      {},
      form({ ...goal, currency: "INR", targetDate: "", targetAmount: "1500.50", note: "" }),
    );
    await addGoalAction({}, form({ ...goal, type: "other", name: "Run", targetAmount: "" }));

    expect(state).toEqual({ ok: true });
    const goals = await asUser("alice", () => getGoals());
    expect(goals.find((g) => g.name === "Buy a house")).toMatchObject({
      targetDate: null,
      note: null,
      targetAmountMinor: 150_050,
      currency: "INR",
      progressPercent: null,
    });
    expect(goals.find((g) => g.name === "Run")).toMatchObject({
      targetAmountMinor: null,
      progressPercent: 0,
    });
  });

  it("reports a blank name and treats blank progress as zero", async () => {
    await setupAdmin("alice");
    expect((await addGoalAction({}, form({ ...goal, name: "" }))).error).toBe("Name is required");

    await addGoalAction({}, form({ ...goal, type: "other" }));
    const [{ id }] = await asUser("alice", () => getGoals());
    await updateGoalProgressAction({}, form({ id: String(id), progressPercent: "40" }));
    const state = await updateGoalProgressAction({}, form({ id: String(id), progressPercent: "" }));

    expect(state).toEqual({ ok: true });
    expect((await asUser("alice", () => getGoals()))[0].progressPercent).toBe(0);
  });

  it("refuses a space viewer's writes", async () => {
    await joinAsViewer();

    const state = await addGoalAction({}, form(goal));

    expect(state.error).toBe(VIEWER_READ_ONLY_MESSAGE);
    expect(await asUser("bob", () => getGoals())).toEqual([]);
  });
});

describe("goal currency", () => {
  it("stores the chosen currency and converts with its minor unit", async () => {
    await setupAdmin("alice");

    await addGoalAction({}, form({ ...goal, currency: "USD", targetAmount: "1500.50" }));
    // The yen has no minor unit, so the amount is stored as typed.
    await addGoalAction({}, form({ ...goal, name: "Trip", currency: "JPY", targetAmount: "1500" }));

    const goals = await asUser("alice", () => getGoals());
    expect(goals.find((g) => g.name === "Buy a house")).toMatchObject({
      targetAmountMinor: 150050,
      currency: "USD",
    });
    expect(goals.find((g) => g.name === "Trip")).toMatchObject({
      targetAmountMinor: 1500,
      currency: "JPY",
    });
  });

  it("refuses an amount with a missing or unknown currency", async () => {
    await setupAdmin("alice");

    for (const currency of ["", "ABC"]) {
      const state = await addGoalAction({}, form({ ...goal, currency, targetAmount: "10" }));
      expect(state.fieldErrors?.currency).toEqual(["Choose a currency"]);
    }
    expect(await asUser("alice", () => getGoals())).toEqual([]);
  });
});
