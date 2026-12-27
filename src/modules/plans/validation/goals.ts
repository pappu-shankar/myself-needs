import { z } from "zod";
import { zPositiveAmount } from "@/lib/validation";
import { GOAL_PRIORITIES, GOAL_TYPES } from "../contracts";

/** ISO 4217 codes `Intl` knows; which ones are offered is the route's choice. */
const ISO_CURRENCIES = new Set(Intl.supportedValuesOf("currency"));

const goalFields = z.object({
  name: z.string({ error: "Name is required" }).min(1, "Name is required"),
  type: z.enum(GOAL_TYPES),
  priority: z.enum(GOAL_PRIORITIES),
  targetDate: z.string().optional(),
  /** What the user types is a major-unit decimal; the action's `toMinor` is the
   * only place it becomes the stored integer. */
  targetAmount: zPositiveAmount.optional(),
  currency: z
    .string()
    .refine((code) => ISO_CURRENCIES.has(code), "Choose a currency")
    .optional(),
  note: z.string().optional(),
});

/** An amount without its currency cannot be converted, so it is never guessed. */
export const addGoalSchema = goalFields.refine(
  (goal) => goal.type !== "financial" || goal.targetAmount == null || goal.currency != null,
  { message: "Choose a currency", path: ["currency"] },
);

export const updateGoalProgressSchema = z.object({
  id: z.coerce.number().int(),
  /** A blank box means 0. */
  progressPercent: z.coerce.number().min(0).max(100).default(0),
});
