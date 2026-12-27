"use client";

import { useState, useTransition } from "react";
import type { ActionState } from "@/modules/core/action/types";
import { callAction } from "./call-action";

interface RunOptions<T> {
  /** Called with the refusal (or the "couldn't reach the app" message) instead
   * of keeping it in `error`, e.g. to show it in a notice. */
  onError?: (message: string, result: ActionState<T>) => void;
}

/**
 * Runs a programmatic (non-form) Server Action in a transition and keeps its
 * error for display. A dropped connection becomes that error instead of the
 * error screen replacing the page, and a lost session also offers a sign-in in
 * a new tab. Success refreshes the page on its own (the
 * action wrapper revalidates), so callers only need `onSuccess` for
 * navigation or local state.
 *
 * `src/test/action-calls.test.ts` refuses a Server Action called directly in a
 * client component; this, `callAction`, `useSafeActionState` and
 * `useOptimisticAction` are the ways in.
 */
export function useRunAction() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run<T>(
    action: () => Promise<ActionState<T> | void>,
    onSuccess?: (data: T | undefined) => void,
    options: RunOptions<T> = {},
  ) {
    setError(null);
    startTransition(async () => {
      const result = await callAction(action);
      if (result.ok) {
        onSuccess?.(result.data);
        return;
      }
      const message = result.error ?? "Something went wrong. Please try again.";
      if (options.onError) options.onError(message, result);
      else setError(message);
    });
  }

  return { pending, error, run, clearError: () => setError(null) };
}
