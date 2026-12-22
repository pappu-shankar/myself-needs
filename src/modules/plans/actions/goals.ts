"use server";

import { defineAction, defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import { toMinor } from "@/lib/format";
import { createGoal, setGoalProgress } from "../service/goals";
import { addGoalSchema, updateGoalProgressSchema } from "../validation/goals";

export type AddGoalState = ActionState;

export const addGoalAction = defineFormAction(
  addGoalSchema,
  (input) => {
    const financial = input.type === "financial";
    const targetAmount = financial ? input.targetAmount : undefined;
    // Without a currency there is no amount (the schema sees to that), and the
    // column's default stands.
    const currency = financial ? input.currency : undefined;

    createGoal({
      name: input.name,
      type: input.type,
      priority: input.priority,
      targetDate: input.targetDate ?? null,
      targetAmountMinor: targetAmount != null && currency ? toMinor(targetAmount, currency) : null,
      currency,
      progressPercent: input.type === "other" ? 0 : null,
      note: input.note ?? null,
    });
  },
  { idempotent: true },
);

export const updateGoalProgressAction = defineFormAction(updateGoalProgressSchema, (input) => {
  setGoalProgress(input.id, input.progressPercent);
});

/** The same progress save for the instant-update caller (no FormData). */
export const setGoalProgressInstantAction = defineAction(updateGoalProgressSchema, (input) => {
  setGoalProgress(input.id, input.progressPercent);
});
