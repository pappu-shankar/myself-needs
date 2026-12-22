import type { ActionState } from "@/modules/core/action/types";
import { announceSignedOut } from "./signed-out";

export const UNREACHABLE_MESSAGE =
  "Couldn't reach the app. Check the connection, then check whether this was saved before trying again.";

/** `fetch` rejects with a TypeError when the request or its response is lost. */
export function isConnectionError(error: unknown): boolean {
  return error instanceof TypeError;
}

/**
 * Calls a Server Action from client code (a button, a loop over chunks) and
 * always comes back with an `ActionState`: a dropped connection becomes the
 * "couldn't reach the app" error instead of a rejection that the error screen
 * would catch, an action that returns nothing (sign-out) counts as ok, and a
 * lost session is announced (see `announceSignedOut`).
 * Anything else, redirects included, is rethrown untouched.
 *
 * Prefer `useRunAction` in a component; use this where the result is awaited
 * in a sequence (imports, undo callbacks, confirm dialogs).
 */
export async function callAction<T = undefined>(
  action: () => Promise<ActionState<T> | void> | ActionState<T> | void,
): Promise<ActionState<T>> {
  try {
    const result = (await action()) ?? { ok: true };
    announceSignedOut(result);
    return result;
  } catch (error) {
    if (!isConnectionError(error)) throw error;
    return { error: UNREACHABLE_MESSAGE };
  }
}
