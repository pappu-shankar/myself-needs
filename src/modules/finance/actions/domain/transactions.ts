"use server";

import type { z } from "zod";
import { defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import { toMinor } from "@/lib/format";
import {
  correctTransaction,
  createTransaction,
  voidTransaction,
} from "../../service/domain/transactions";
import type { NewTransaction } from "../../db/queries/domain/transactions";
import { getAccountCurrency } from "../../service/domain/accounts";
import {
  correctTransactionSchema,
  transactionSchema,
  voidTransactionSchema,
} from "../../validation/transactions";

export type AddTransactionState = ActionState;
export type VoidTransactionState = ActionState;
export type CorrectTransactionState = ActionState;

/**
 * Form values to a ledger row. Currency is pinned at the account, so the
 * exponent to convert with is the account's, not an assumed two decimals.
 */
function toNewTransaction(input: z.output<typeof transactionSchema>): NewTransaction {
  const currency = getAccountCurrency(input.accountId);
  const toAccountId = input.type === "transfer" ? (input.toAccountId ?? null) : null;
  const toCurrency = toAccountId === null ? null : getAccountCurrency(toAccountId);
  const crossCurrency = toCurrency !== null && toCurrency !== currency;

  return {
    type: input.type,
    accountId: input.accountId,
    toAccountId,
    categoryId: input.type === "transfer" ? null : (input.categoryId ?? null),
    amountMinor: toMinor(input.amount, currency),
    currency,
    // Both legs only where they mean something: the service rejects a second
    // leg on a same-currency transfer, since two sides of one movement could
    // then disagree.
    toAmountMinor:
      crossCurrency && input.toAmount !== undefined ? toMinor(input.toAmount, toCurrency) : null,
    toCurrency: crossCurrency ? toCurrency : null,
    date: input.date,
    note: input.note ?? null,
  };
}

export const addTransactionAction = defineFormAction(
  transactionSchema,
  (input) => {
    createTransaction(toNewTransaction(input));
  },
  { name: "finance:add-transaction" },
);

/**
 * Reverses a transaction that should never have been entered. The reason is a
 * required field, not an optional note: a row marked reversed with no stated
 * reason is a correction trail that can't be audited, which is worse than the
 * wrong number it replaced.
 */
export const voidTransactionAction = defineFormAction(
  voidTransactionSchema,
  (input) => {
    voidTransaction(input.id, input.reason);
  },
  { name: "finance:void-transaction" },
);

/**
 * Corrects a transaction. The submitted row is the *replacement*; the service
 * voids the original, inserts this through the same validation `createTransaction`
 * uses, and points the voided row forward at the new one.
 */
export const correctTransactionAction = defineFormAction(
  correctTransactionSchema,
  (input) => {
    correctTransaction(input.id, toNewTransaction(input), input.reason);
  },
  { name: "finance:correct-transaction" },
);
