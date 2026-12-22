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
import { ensureActionReplaysTable } from "@/test/action-replays";
import { ALREADY_SAVED_MESSAGE, IDEMPOTENCY_FIELD } from "@/modules/core/action/types";
import { getGoals } from "../service/goals";
import { addGoalAction } from "./goals";

beforeEach(async () => {
  setupMultiUserEnv();
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  await setupAdmin("alice");
  await asUser("alice", () => ensureActionReplaysTable());
});

afterEach(() => {
  vi.restoreAllMocks();
  teardownMultiUserEnv();
});

const KEY_A = "6f1c2b0e-8a4d-4e1f-9b2c-3d4e5f6a7b8c";
const KEY_B = "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";

function submission(key: string | null, name = "Run a 10k") {
  const data = form({ name, type: "other", priority: "important" });
  if (key) data.set(IDEMPOTENCY_FIELD, key);
  return data;
}

const goalNames = async () => (await asUser("alice", () => getGoals())).map((g) => g.name);

describe("Add goal after a lost response (F-23)", () => {
  it("a retry with the same key returns the first result and saves one goal", async () => {
    const first = await addGoalAction({}, submission(KEY_A));
    const retry = await addGoalAction({}, submission(KEY_A));

    expect(first).toEqual({ ok: true });
    expect(retry).toEqual(first);
    expect(await goalNames()).toEqual(["Run a 10k"]);
  });

  it("a different key is a new submission and saves a second goal", async () => {
    await addGoalAction({}, submission(KEY_A));
    expect(await addGoalAction({}, submission(KEY_B))).toEqual({ ok: true });
    expect(await goalNames()).toHaveLength(2);
  });

  it("a retry with edited values says the first version was saved, without saving again", async () => {
    await addGoalAction({}, submission(KEY_A));
    const edited = await addGoalAction({}, submission(KEY_A, "Run a half marathon"));

    expect(edited).toMatchObject({ error: ALREADY_SAVED_MESSAGE, kind: "alreadySaved" });
    expect(await goalNames()).toEqual(["Run a 10k"]);
  });

  it("a refused submission isn't remembered, so the corrected one saves", async () => {
    expect((await addGoalAction({}, submission(KEY_A, ""))).error).toBe("Name is required");
    expect(await addGoalAction({}, submission(KEY_A))).toEqual({ ok: true });
    expect(await goalNames()).toEqual(["Run a 10k"]);
  });

  it("without a key, every submission saves (as before)", async () => {
    await addGoalAction({}, submission(null));
    await addGoalAction({}, submission(null));
    expect(await goalNames()).toHaveLength(2);
  });

  it("never echoes the key back or validates it as a field", async () => {
    const refused = await addGoalAction({}, submission(KEY_A, ""));
    expect(refused.values).not.toHaveProperty(IDEMPOTENCY_FIELD);
  });
});
