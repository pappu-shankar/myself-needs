import { z } from "zod";
import { zPositiveAmount } from "@/lib/validation";
import { GOAL_PRIORITIES, GOAL_TYPES } from "../contracts";

export const addGoalSchema = z.object({
  name: z.string({ error: "Name is required" }).min(1, "Name is required"),
  type: z.enum(GOAL_TYPES),
  priority: z.enum(GOAL_PRIORITIES),
  targetDate: z.string().optional(),
  /** What the user types is a major-unit decimal; the action's `toMinor` is the
   * only place it becomes the stored integer. */
  targetAmount: zPositiveAmount.optional(),
  note: z.string().optional(),
});

export const updateGoalProgressSchema = z.object({
  id: z.coerce.number().int(),
  /** A blank box means 0. */
  progressPercent: z.coerce.number().min(0).max(100).default(0),
});
