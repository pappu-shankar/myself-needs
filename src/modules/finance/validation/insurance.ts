import { z } from "zod";
import {
  zCheckbox,
  zId,
  zIsoDate,
  zOptionalText,
  zPositiveAmountAnyCurrency,
  zText,
} from "@/lib/validation";
import { INSURANCE_TYPES, RECURRING_FREQUENCIES } from "../types";

export const insurancePolicySchema = z.object({
  type: z.enum(INSURANCE_TYPES),
  provider: z.string({ error: "Provider is required" }).min(1, "Provider is required"),
  name: z.string({ error: "Name is required" }).min(1, "Name is required"),
  policyNumber: z.string().optional(),
  sumAssured: z.coerce.number().positive().optional(),
  premiumAmount: z.coerce
    .number({ error: "Premium amount must be greater than 0" })
    .positive("Premium amount must be greater than 0"),
  premiumFrequency: z.enum(RECURRING_FREQUENCIES),
  startDate: z.string({ error: "Start date is required" }).min(1, "Start date is required"),
  renewalDate: z.string().optional(),
  notes: z.string().optional(),
  is80cEligible: zCheckbox,
  is80dEligible: zCheckbox,
  recurringRuleId: z.coerce.number().int().optional(),
});

/** Only the fields the form changed are sent. */
export const editInsurancePolicySchema = z.object({
  id: zId,
  type: z.enum(INSURANCE_TYPES).optional(),
  provider: zText("Provider").optional(),
  name: zText("Name").optional(),
  policyNumber: zOptionalText(100),
  sumAssured: zPositiveAmountAnyCurrency.optional(),
  premiumAmount: zPositiveAmountAnyCurrency.optional(),
  premiumFrequency: z.enum(RECURRING_FREQUENCIES).optional(),
  startDate: zIsoDate.optional(),
  renewalDate: zIsoDate.optional(),
  notes: zOptionalText(),
  is80cEligible: zCheckbox.optional(),
  is80dEligible: zCheckbox.optional(),
});

export const insurancePolicyIdSchema = z.object({ id: zId });
