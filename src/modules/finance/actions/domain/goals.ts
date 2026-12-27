"use server";

import { defineFormAction } from "@/modules/core/action/define-action";
import { toMinorIn } from "../../service/utility/minor";
import { DomainError } from "@/modules/core/errors";
import {
  archiveGoalById,
  createGoal,
  deleteGoalById,
  editGoal,
  getGoal,
  unarchiveGoalById,
} from "../../service/domain/goals";
import { addGoalSchema, editGoalSchema, goalIdSchema } from "../../validation/goals";
import { getBaseCurrency } from "../../db/queries/config/settings";

export const addGoalAction = defineFormAction(
  addGoalSchema,
  (input) => {
    const currency = getBaseCurrency();
    createGoal({
      name: input.name,
      kind: input.kind ?? "other",
      targetAmountMinor: toMinorIn(input.targetAmount, currency),
      currency,
      targetDate: input.targetDate ?? null,
      priority: input.priority ?? "important",
      notes: input.notes ?? null,
    });
  },
  { name: "finance:add-goal", idempotent: true },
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
        input.targetAmount === undefined ? undefined : toMinorIn(input.targetAmount, currency),
      targetDate: input.targetDate,
      priority: input.priority,
      notes: input.notes,
    });
  },
  { name: "finance:edit-goal" },
);

export const archiveGoalAction = defineFormAction(
  goalIdSchema,
  (input) => {
    archiveGoalById(input.id);
  },
  { name: "finance:archive-goal" },
);

export const unarchiveGoalAction = defineFormAction(
  goalIdSchema,
  (input) => {
    unarchiveGoalById(input.id);
  },
  { name: "finance:unarchive-goal" },
);

/** Refused when holdings or recurring rules point at the goal; the message says to archive it. */
export const deleteGoalAction = defineFormAction(
  goalIdSchema,
  (input) => {
    deleteGoalById(input.id);
  },
  { name: "finance:delete-goal" },
);
