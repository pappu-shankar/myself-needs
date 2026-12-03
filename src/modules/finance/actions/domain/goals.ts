"use server";

import { z } from "zod";
import { defineFormAction } from "@/modules/core/action/define-action";
import { toMinor } from "@/lib/format";
import { zId, zIsoDate, zOptionalText, zPositiveAmount, zText } from "@/lib/validation";
import { DomainError } from "@/modules/core/errors";
import { createGoal, editGoal, getGoal, retireGoal } from "../../service/domain/goals";
import { GOAL_KINDS } from "../../db/schema/domain/goals";
import { GOAL_PRIORITIES } from "../../db/schema/domain/goals";
import { getBaseCurrency } from "../../db/queries/config/settings";

const addGoalSchema = z.object({
  name: zText("Name"),
  kind: z.enum(GOAL_KINDS).optional(),
  targetAmount: zPositiveAmount,
  targetDate: zIsoDate.optional(),
  priority: z.enum(GOAL_PRIORITIES).optional(),
  notes: zOptionalText(),
});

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

const editGoalSchema = z.object({
  id: zId,
  name: zText("Name").optional(),
  kind: z.enum(GOAL_KINDS).optional(),
  targetAmount: zPositiveAmount.optional(),
  targetDate: zIsoDate.optional(),
  priority: z.enum(GOAL_PRIORITIES).optional(),
  notes: zOptionalText(),
});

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
  z.object({ id: zId }),
  (input) => {
    retireGoal(input.id);
  },
  { name: "finance:retire-goal" },
);
