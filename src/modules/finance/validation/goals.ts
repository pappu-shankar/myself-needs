import { z } from "zod";
import { zId, zIsoDate, zOptionalText, zPositiveAmount, zText } from "@/lib/validation";
import { GOAL_KINDS, GOAL_PRIORITIES } from "../db/schema/domain/goals";

export const addGoalSchema = z.object({
  name: zText("Name"),
  kind: z.enum(GOAL_KINDS).optional(),
  targetAmount: zPositiveAmount,
  targetDate: zIsoDate.optional(),
  priority: z.enum(GOAL_PRIORITIES).optional(),
  notes: zOptionalText(),
});

export const editGoalSchema = z.object({
  id: zId,
  name: zText("Name").optional(),
  kind: z.enum(GOAL_KINDS).optional(),
  targetAmount: zPositiveAmount.optional(),
  targetDate: zIsoDate.optional(),
  priority: z.enum(GOAL_PRIORITIES).optional(),
  notes: zOptionalText(),
});

export const goalIdSchema = z.object({ id: zId });
