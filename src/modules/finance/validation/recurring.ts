import { z } from "zod";
import { zId, zIsoDate, zOptionalText, zPositiveAmountAnyCurrency } from "@/lib/validation";
import { TRANSACTION_TYPES, RECURRING_FREQUENCIES } from "../types";

export const recurringRuleSchema = z
  .object({
    type: z.enum(TRANSACTION_TYPES, { error: "Pick a transaction type" }),
    accountId: zId,
    toAccountId: zId.optional(),
    categoryId: zId.optional(),
    amount: zPositiveAmountAnyCurrency,
    frequency: z.enum(RECURRING_FREQUENCIES, { error: "Pick a frequency" }),
    startDate: zIsoDate,
    endDate: zIsoDate.optional(),
    note: zOptionalText(),
    linkedGoalId: zId.optional(),
  })
  .refine((data) => data.type !== "transfer" || data.toAccountId !== undefined, {
    message: "Destination account is required for transfers",
    path: ["toAccountId"],
  })
  .refine((data) => data.type === "transfer" || data.categoryId !== undefined, {
    message: "Category is required",
    path: ["categoryId"],
  })
  .refine((data) => data.type !== "transfer" || data.accountId !== data.toAccountId, {
    message: "Source and destination accounts must be different",
    path: ["toAccountId"],
  });

/**
 * `periodStart` is the due date the confirm form was pre-filled from — the
 * service re-derives the live due worklist and rejects anything not actually
 * due before trusting it.
 */
export const confirmRecurringSchema = z.object({
  ruleId: zId,
  periodStart: zIsoDate,
  amount: zPositiveAmountAnyCurrency,
  /** Only for a cross-currency rule: what actually landed. */
  toAmount: zPositiveAmountAnyCurrency.optional(),
  date: zIsoDate,
  note: zOptionalText(),
});

export const editRecurringRuleSchema = z.object({
  id: zId,
  type: z.enum(TRANSACTION_TYPES).optional(),
  accountId: zId.optional(),
  toAccountId: zId.optional(),
  categoryId: zId.optional(),
  amount: zPositiveAmountAnyCurrency.optional(),
  frequency: z.enum(RECURRING_FREQUENCIES).optional(),
  startDate: zIsoDate.optional(),
  endDate: zIsoDate.optional(),
  note: zOptionalText(),
  linkedGoalId: zId.optional(),
});

export const recurringRuleIdSchema = z.object({ id: zId });
