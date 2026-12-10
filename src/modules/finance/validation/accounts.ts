import { z } from "zod";
import { zCheckbox, zId } from "@/lib/validation";
import { ACCOUNT_TYPES } from "../types";
import { CURRENCIES } from "../db/schema/currency";

/**
 * The form collects what people type: major-unit amounts (₹1,234.56) and
 * percentages (8.65). Converting to minor units and basis points happens in the
 * action, at the boundary, and nothing downstream sees a float. The account's
 * own currency picks the exponent, so this stays correct for a currency that is
 * not 2-decimal.
 */
export const accountSchema = z.object({
  name: z.string({ error: "Name is required" }).min(1, "Name is required"),
  type: z.enum(ACCOUNT_TYPES),
  currency: z.enum(CURRENCIES).optional(),
  openingBalance: z.coerce.number().default(0),
  creditLimit: z.coerce.number().optional(),
  interestRate: z.coerce.number().optional(),
  originalAmount: z.coerce.number().optional(),
  emiAmount: z.coerce.number().optional(),
  tenureMonths: z.coerce.number().int().optional(),
  /** Only meaningful for `receivable` — see account-form.tsx. */
  includeInNetWorth: zCheckbox,
});

/**
 * Every field is optional: the form only sends what it changed, and the service
 * re-applies the create-time validation to the merged row.
 */
export const editAccountSchema = z.object({
  id: zId,
  name: z.string().min(1, "Name is required").optional(),
  type: z.enum(ACCOUNT_TYPES).optional(),
  currency: z.enum(CURRENCIES).optional(),
  openingBalance: z.coerce.number().optional(),
  creditLimit: z.coerce.number().optional(),
  interestRate: z.coerce.number().optional(),
  originalAmount: z.coerce.number().optional(),
  emiAmount: z.coerce.number().optional(),
  tenureMonths: z.coerce.number().int().optional(),
  includeInNetWorth: zCheckbox.optional(),
});

/** Archive, restore and delete all name one account. */
export const accountIdSchema = z.object({ id: zId });
