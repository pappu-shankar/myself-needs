"use server";

import { defineFormAction } from "@/modules/core/action/define-action";
import { toMinor } from "@/lib/format";
import { DomainError } from "@/modules/core/errors";
import { createGoal, editGoal, getGoal, retireGoal } from "../../service/domain/goals";
import { addGoalSchema, editGoalSchema, goalIdSchema } from "../../validation/goals";
import { getBaseCurrency } from "../../db/queries/config/settings";

export interface AddGoalState {
  error?: string;
}

export const addGoalAction = defineFormAction(
  addGoalSchema,
  (input) => {
    const currency = getBaseCurrency();
    createGoal({
      name: input.name,
      kind: input.kind ?? "other",
      targetAmountMinor: toMinor(input.targetAmount, currency),
      currency,
      targetDate: input.targetDate ?? null,
      priority: input.priority ?? "important",
      notes: input.notes ?? null,
    });
  },
  { name: "finance:add-goal" },
);

export const editGoalAction = defineFormAction(
  editGoalSchema,
  (input) => {
    const goal = getGoal(input.id);
    if (!goal) throw new DomainError("That goal no longer exists.");
    const currency = goal.currency;

    editGoal(input.id, {
      name: input.name,
      kind: input.kind,
      targetAmountMinor:
        input.targetAmount === undefined ? undefined : toMinor(input.targetAmount, currency),
      targetDate: input.targetDate,
      priority: input.priority,
      notes: input.notes,
    });
  },
  { name: "finance:edit-goal" },
);

export const retireGoalAction = defineFormAction(
  goalIdSchema,
  (input) => {
    retireGoal(input.id);
  },
  { name: "finance:retire-goal" },
);
