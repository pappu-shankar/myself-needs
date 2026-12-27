import "server-only";
import { createHash } from "node:crypto";
import { and, eq, lt, or } from "drizzle-orm";
import { getDb } from "@/modules/core/db/client";
import { actionReplays } from "@/modules/core/db/schema/action-replays";
import type { ActionState } from "./types";

/** How long a finished save can be replayed: longer than anyone waits to retry. */
export const REPLAY_TTL_MS = 24 * 60 * 60 * 1000;
/** A first submission still `pending` after this has crashed; a retry may run. */
export const STALE_CLAIM_MS = 2 * 60 * 1000;

export type Claim =
  /** First time this key is seen (or its earlier run crashed): run the handler. */
  | { kind: "run" }
  /** Already saved with the same values: return this instead of saving again. */
  | { kind: "replay"; result: ActionState<unknown> }
  /** Already saved, but the retry carries different values. */
  | { kind: "changed" }
  /** The first submission is still running. */
  | { kind: "running" };

/** SHA-256 over the submitted fields (key and React's own fields left out). */
export function hashSubmission(formData: FormData, skip: (key: string) => boolean): string {
  const hash = createHash("sha256");
  const keys = [...new Set(formData.keys())].filter((key) => !skip(key)).sort();
  for (const key of keys) {
    hash.update(`${key}\0`);
    for (const value of formData.getAll(key)) {
      hash.update(
        typeof value === "string"
          ? `s:${value}\0`
          : `f:${value.name}:${value.size}:${value.type}\0`,
      );
    }
  }
  return hash.digest("hex");
}

/**
 * Looks the key up in the current vault and, when nothing is recorded, records
 * a `pending` claim so a retry arriving while the first save runs doesn't run
 * too. Prunes expired rows in the same write. One synchronous transaction, so
 * two requests can't both claim the key.
 */
export function claimReplay(
  key: string,
  userId: string,
  requestHash: string,
  now = Date.now(),
): Claim {
  return getDb().transaction((tx) => {
    tx.delete(actionReplays)
      .where(
        or(
          lt(actionReplays.createdAt, now - REPLAY_TTL_MS),
          and(
            eq(actionReplays.status, "pending"),
            lt(actionReplays.createdAt, now - STALE_CLAIM_MS),
          ),
        ),
      )
      .run();
    const row = tx.select().from(actionReplays).where(eq(actionReplays.key, key)).get();
    if (!row) {
      tx.insert(actionReplays)
        .values({ key, userId, status: "pending", requestHash, result: null, createdAt: now })
        .run();
      return { kind: "run" } as const;
    }
    // Someone else's key in a shared space: never hand over their result.
    if (row.userId !== userId || row.requestHash !== requestHash) {
      return row.status === "done"
        ? ({ kind: "changed" } as const)
        : ({ kind: "running" } as const);
    }
    if (row.status === "pending") return { kind: "running" } as const;
    return {
      kind: "replay",
      result: JSON.parse(row.result ?? "{}") as ActionState<unknown>,
    } as const;
  });
}

/** The first run succeeded: keep its result for a retry. */
export function completeReplay(key: string, result: ActionState<unknown>): void {
  getDb()
    .update(actionReplays)
    .set({ status: "done", result: JSON.stringify(result) })
    .where(eq(actionReplays.key, key))
    .run();
}

/** The first run failed or was refused: forget the key, so a resubmit runs again. */
export function releaseReplay(key: string): void {
  getDb().delete(actionReplays).where(eq(actionReplays.key, key)).run();
}
