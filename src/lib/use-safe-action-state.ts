"use client";

import { useActionState } from "react";
import { isConnectionError, UNREACHABLE_MESSAGE } from "./call-action";
import { announceSignedOut } from "./signed-out";
import { useIdempotencyKey } from "./idempotency-key";

export { isConnectionError, UNREACHABLE_MESSAGE };

/** React resets a form once its action returns. Cancel that one reset. */
function keepTypedValues(): void {
  const cancel = (event: Event) => event.preventDefault();
  document.addEventListener("reset", cancel, { capture: true, once: true });
  setTimeout(() => document.removeEventListener("reset", cancel, true), 500);
}

/**
 * `useActionState` for Server Actions. A dropped connection becomes an `error`
 * in the form's own state, with the typed values left in place, instead of the
 * error screen replacing the page. A save made after the session ended does
 * the same and offers a sign-in in a new tab, so the form can be resubmitted.
 * Every FormData submission carries the form's idempotency key, so a retry of
 * an `idempotent` create action can't save twice.
 * Anything else, redirects included, is rethrown untouched.
 */
export function useSafeActionState<
  State extends { ok?: boolean; error?: string; kind?: string },
  Payload,
>(
  action: (state: Awaited<State>, payload: Payload) => State | Promise<State>,
  initialState: Awaited<State>,
) {
  const idempotency = useIdempotencyKey();
  return useActionState<State, Payload>(async (previous, payload) => {
    if (payload instanceof FormData) idempotency.stamp(payload);
    try {
      const result = await action(previous, payload);
      idempotency.settle(result);
      if (announceSignedOut(result)) keepTypedValues();
      return result;
    } catch (error) {
      if (!isConnectionError(error)) throw error;
      keepTypedValues();
      return { ...previous, ok: undefined, error: UNREACHABLE_MESSAGE };
    }
  }, initialState);
}
