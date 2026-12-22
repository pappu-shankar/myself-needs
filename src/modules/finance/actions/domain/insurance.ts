"use server";

import { defineFormAction } from "@/modules/core/action/define-action";
import {
  archiveInsurancePolicyById,
  createInsurancePolicy,
  deleteInsurancePolicyById,
  editInsurancePolicy,
  getInsurancePolicy,
  unarchiveInsurancePolicyById,
} from "../../service/domain/insurance";
import {
  editInsurancePolicySchema,
  insurancePolicyIdSchema,
  insurancePolicySchema,
} from "../../validation/insurance";
import { toMinorIn } from "../../service/utility/minor";
import { DomainError } from "@/modules/core/errors";
import { getBaseCurrency } from "../../db/queries/config/settings";

export const addInsurancePolicyAction = defineFormAction(
  insurancePolicySchema,
  (input) => {
    // No currency field on the policy form yet, so a policy is denominated in
    // what the vault reports in.
    const currency = getBaseCurrency();

    createInsurancePolicy({
      type: input.type,
      provider: input.provider,
      name: input.name,
      policyNumber: input.policyNumber ?? null,
      currency,
      sumAssuredMinor:
        input.sumAssured === undefined ? null : toMinorIn(input.sumAssured, currency),
      premiumAmountMinor: toMinorIn(input.premiumAmount, currency),
      premiumFrequency: input.premiumFrequency,
      startDate: input.startDate,
      renewalDate: input.renewalDate ?? null,
      notes: input.notes ?? null,
      is80cEligible: input.is80cEligible,
      is80dEligible: input.is80dEligible,
      recurringRuleId: input.recurringRuleId ?? null,
    });
  },
  { name: "finance:add-insurance-policy", idempotent: true },
);

/**
 * Edit / archive / delete.
 *
 * Only the fields the form actually changed are sent, and the service re-runs
 * the create-time validation on the merged row. Major-unit amounts convert with
 * the **policy's own** currency, read from the stored row rather than assumed —
 * the create path can default to the base currency because the row does not
 * exist yet, but an edit must not re-interpret an existing policy's amounts.
 */
export const editInsurancePolicyAction = defineFormAction(
  editInsurancePolicySchema,
  (input) => {
    const policy = getInsurancePolicy(input.id);
    if (!policy) throw new DomainError("That insurance policy no longer exists.");
    const currency = policy.currency;

    editInsurancePolicy(input.id, {
      type: input.type,
      provider: input.provider,
      name: input.name,
      policyNumber: input.policyNumber,
      sumAssuredMinor:
        input.sumAssured === undefined ? undefined : toMinorIn(input.sumAssured, currency),
      premiumAmountMinor:
        input.premiumAmount === undefined ? undefined : toMinorIn(input.premiumAmount, currency),
      premiumFrequency: input.premiumFrequency,
      startDate: input.startDate,
      renewalDate: input.renewalDate,
      notes: input.notes,
      is80cEligible: input.is80cEligible,
      is80dEligible: input.is80dEligible,
    });
  },
  { name: "finance:edit-insurance-policy" },
);

export const archiveInsurancePolicyAction = defineFormAction(
  insurancePolicyIdSchema,
  (input) => {
    archiveInsurancePolicyById(input.id);
  },
  { name: "finance:archive-insurance-policy" },
);

export const unarchiveInsurancePolicyAction = defineFormAction(
  insurancePolicyIdSchema,
  (input) => {
    unarchiveInsurancePolicyById(input.id);
  },
  { name: "finance:unarchive-insurance-policy" },
);

/** Refused by the service once a premium has been logged under the policy. */
export const deleteInsurancePolicyAction = defineFormAction(
  insurancePolicyIdSchema,
  (input) => {
    deleteInsurancePolicyById(input.id);
  },
  { name: "finance:delete-insurance-policy" },
);
