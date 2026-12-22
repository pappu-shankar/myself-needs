// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { setupTestDb, teardownTestDb } from "@/test/db";
import { ensureActionReplaysTable } from "@/test/action-replays";
import {
  claimReplay,
  completeReplay,
  hashSubmission,
  releaseReplay,
  REPLAY_TTL_MS,
  STALE_CLAIM_MS,
} from "./replay-store";

beforeEach(() => {
  setupTestDb();
  ensureActionReplaysTable();
});
afterEach(() => teardownTestDb());

const KEY = "6f1c2b0e-8a4d-4e1f-9b2c-3d4e5f6a7b8c";
const T0 = 1_700_000_000_000;

describe("replay store", () => {
  it("claims once, replays after completion and forgets a released key", () => {
    expect(claimReplay(KEY, "u1", "h", T0)).toEqual({ kind: "run" });
    expect(claimReplay(KEY, "u1", "h", T0 + 1)).toEqual({ kind: "running" });
    completeReplay(KEY, { ok: true, data: { id: 7 } });
    expect(claimReplay(KEY, "u1", "h", T0 + 2)).toEqual({
      kind: "replay",
      result: { ok: true, data: { id: 7 } },
    });
    expect(claimReplay(KEY, "u1", "other", T0 + 3)).toEqual({ kind: "changed" });
    // Another member of a shared space never gets this result.
    expect(claimReplay(KEY, "u2", "h", T0 + 4)).toEqual({ kind: "changed" });
    releaseReplay(KEY);
    expect(claimReplay(KEY, "u1", "h", T0 + 5)).toEqual({ kind: "run" });
  });

  it("lets a retry run once a crashed claim is stale, and prunes after a day", () => {
    claimReplay(KEY, "u1", "h", T0);
    expect(claimReplay(KEY, "u1", "h", T0 + STALE_CLAIM_MS + 1)).toEqual({ kind: "run" });
    completeReplay(KEY, { ok: true });
    expect(claimReplay(KEY, "u1", "h", T0 + REPLAY_TTL_MS)).toMatchObject({ kind: "replay" });
    expect(claimReplay(KEY, "u1", "h", T0 + STALE_CLAIM_MS + REPLAY_TTL_MS + 2)).toEqual({
      kind: "run",
    });
  });

  it("hashes the submitted fields, not the key or React's own fields", () => {
    const skip = (key: string) => key === "k" || key.startsWith("$ACTION");
    const a = new FormData();
    a.set("name", "Run");
    a.set("k", "1");
    const b = new FormData();
    b.set("$ACTION_ID_x", "");
    b.set("k", "2");
    b.set("name", "Run");
    expect(hashSubmission(a, skip)).toBe(hashSubmission(b, skip));
    b.set("name", "Walk");
    expect(hashSubmission(a, skip)).not.toBe(hashSubmission(b, skip));
  });
});
