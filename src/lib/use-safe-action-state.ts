"use client";

import { useActionState } from "react";

export const UNREACHABLE_MESSAGE =
  "Couldn't reach the app. Check the connection, then check whether this was saved before trying again.";

/** `fetch` rejects with a TypeError when the request or its response is lost. */
export function isConnectionError(error: unknown): boolean {
  return error instanceof TypeError;
}

/** React resets a form once its action returns. Cancel that one reset. */
function keepTypedValues(): void {
  const cancel = (event: Event) => event.preventDefault();
  document.addEventListener("reset", cancel, { capture: true, once: true });
  setTimeout(() => document.removeEventListener("reset", cancel, true), 500);
}

/**
 * `useActionState` for Server Actions. A dropped connection becomes an `error`
 * in the form's own state, with the typed values left in place, instead of the
 * error screen replacing the page. Anything else, redirects included, is
 * rethrown untouched.
 */
export function useSafeActionState<State extends { ok?: boolean; error?: string }, Payload>(
  action: (state: Awaited<State>, payload: Payload) => State | Promise<State>,
  initialState: Awaited<State>,
) {
  return useActionState<State, Payload>(async (previous, payload) => {
    try {
      return await action(previous, payload);
    } catch (error) {
      if (!isConnectionError(error)) throw error;
      keepTypedValues();
      return { ...previous, ok: undefined, error: UNREACHABLE_MESSAGE };
    }
  }, initialState);
}
