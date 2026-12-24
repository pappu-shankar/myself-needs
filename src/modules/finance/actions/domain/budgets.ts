"use server";

import { defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import { toMinorIn } from "../../service/utility/minor";
import { createBudget } from "../../service/domain/budgets";
import { budgetSchema } from "../../validation/budgets";
import { getBaseCurrency } from "../../db/queries/config/settings";

export type AddBudgetState = ActionState;

/** Upsert by (categoryId, effectiveFrom) — see `createBudget`. */
export const addBudgetAction = defineFormAction(
  budgetSchema,
  (input) => {
    // The limit is set in the budget's own currency, and spend in another
    // currency converts into it for comparison rather than the limit
    // converting out — see docs/prd/finance/budgets.md.
    const currency = input.currency ?? getBaseCurrency();
    createBudget({
      categoryId: input.categoryId,
      effectiveFrom: input.effectiveFrom,
      currency,
      monthlyLimitMinor: toMinorIn(input.monthlyLimit, currency),
    });
  },
  { name: "finance:add-budget", idempotent: true },
);
