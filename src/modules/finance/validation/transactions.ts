import { z } from "zod";
import { zId, zIsoDate, zOptionalText, zPositiveAmountAnyCurrency, zText } from "@/lib/validation";
import { TRANSACTION_TYPES } from "../types";

const transactionFields = {
  type: z.enum(TRANSACTION_TYPES, { error: "Pick a transaction type" }),
  accountId: zId,
  toAccountId: zId.optional(),
  categoryId: zId.optional(),
  amount: zPositiveAmountAnyCurrency,
  /** Only for a transfer between accounts in different currencies: what
   * actually landed. The rate is then implied by the two legs, so no rate
   * lookup can disagree with what the bank did. */
  toAmount: zPositiveAmountAnyCurrency.optional(),
  date: zIsoDate,
  note: zOptionalText(),
};

/**
 * The cross-field rules, as one callback rather than a chain of `.refine`s, so
 * the correction form is validated by exactly the same rules as the add form.
 * A correction that could be entered through a laxer schema would be a way to
 * write a row the add path refuses.
 */
function checkTransactionRules(
  data: { type: string; accountId: number; toAccountId?: number; categoryId?: number },
  ctx: z.RefinementCtx,
) {
  if (data.type === "transfer") {
    if (data.toAccountId === undefined) {
      ctx.addIssue({
        code: "custom",
        message: "Destination account is required for transfers",
        path: ["toAccountId"],
      });
    } else if (data.toAccountId === data.accountId) {
      ctx.addIssue({
        code: "custom",
        message: "Source and destination accounts must be different",
        path: ["toAccountId"],
      });
    }
  } else if (data.categoryId === undefined) {
    ctx.addIssue({ code: "custom", message: "Category is required", path: ["categoryId"] });
  }
}

export const transactionSchema = z.object(transactionFields).superRefine(checkTransactionRules);

/**
 * Reversing a transaction needs a reason, not an optional note: a row marked
 * reversed with no stated reason is a correction trail that can't be audited.
 */
export const voidTransactionSchema = z.object({ id: zId, reason: zText("A reason") });

/** The replacement row, plus the original's id and why it is being replaced. */
export const correctTransactionSchema = z
  .object({ ...transactionFields, id: zId, reason: zText("A reason") })
  .superRefine(checkTransactionRules);
