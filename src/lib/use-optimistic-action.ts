"use client";

import { useOptimistic, useTransition } from "react";
import { useNotify } from "@/components/shell/notices";
import type { ActionState } from "@/modules/core/action/types";
import { announceSignedOut } from "./signed-out";

/**
 * An instant update. `perform(input)` shows the change at once, calls the
 * server, and if the server refuses, puts the old value back and says why. On
 * success the action's own refresh brings the committed value in line.
 *
 * Use it for one-tap changes that almost always succeed (ticking a dose, a
 * set, a goal step), not for forms that need validation feedback.
 */
export function useOptimisticAction<TState, TInput>(
  committed: TState,
  apply: (state: TState, input: TInput) => TState,
  run: (input: TInput) => Promise<ActionState<unknown>>,
): { state: TState; pending: boolean; perform: (input: TInput) => void } {
  const notify = useNotify();
  const [state, addOptimistic] = useOptimistic(committed, apply);
  const [pending, startTransition] = useTransition();

  function perform(input: TInput) {
    startTransition(async () => {
      addOptimistic(input);
      try {
        const result = await run(input);
        if (announceSignedOut(result)) return;
        if (result.error) notify({ message: result.error, tone: "error" });
      } catch {
        notify({
          message: "Couldn't reach the app. Check the connection and try again.",
          tone: "error",
        });
      }
    });
  }

  return { state, pending, perform };
}
