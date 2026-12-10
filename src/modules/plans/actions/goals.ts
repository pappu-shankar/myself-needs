"use server";

import { defineAction, defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import { toMinor } from "@/lib/format";
import { createGoal, setGoalProgress } from "../service/goals";
import { addGoalSchema, updateGoalProgressSchema } from "../validation/goals";

/**
 * Goals have no currency picker yet, so every goal is stored in the column's
 * default. It is named here instead of left implicit because the exponent
 * `toMinor` divides by and the currency the row is stored with have to be the
 * same one: converting at 100 paise and storing a 0-decimal currency is a
 * 100× error that nothing downstream can detect.
 */
const GOAL_CURRENCY = "INR";

export type AddGoalState = ActionState;

export const addGoalAction = defineFormAction(addGoalSchema, (input) => {
  const targetAmount = input.type === "financial" ? input.targetAmount : undefined;

  createGoal({
    name: input.name,
    type: input.type,
    priority: input.priority,
    targetDate: input.targetDate ?? null,
    targetAmountMinor: targetAmount != null ? toMinor(targetAmount, GOAL_CURRENCY) : null,
    currency: GOAL_CURRENCY,
    progressPercent: input.type === "other" ? 0 : null,
    note: input.note ?? null,
  });
});

export type UpdateGoalProgressState = ActionState;

export const updateGoalProgressAction = defineFormAction(updateGoalProgressSchema, (input) => {
  setGoalProgress(input.id, input.progressPercent);
});

/** The same progress save for the instant-update caller (no FormData). */
export const setGoalProgressInstantAction = defineAction(updateGoalProgressSchema, (input) => {
  setGoalProgress(input.id, input.progressPercent);
});
