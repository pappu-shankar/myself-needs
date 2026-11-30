"use client";

import { useActionState, useEffect, useRef } from "react";
import { todayIso } from "@/lib/dates";
import {
  addInsurancePolicyAction,
  editInsurancePolicyAction,
  type AddInsurancePolicyState,
} from "@/modules/finance/actions/domain/insurance";
import type { ActionState } from "@/modules/core/action/types";
import { INSURANCE_TYPES, RECURRING_FREQUENCIES } from "@/modules/finance/contracts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField, FormFieldAction } from "@/components/ui/form-field";

export interface InsurancePolicyFormData {
  id: number;
  type: string;
  provider: string;
  name: string;
  policyNumber: string | null;
  currency: string;
  sumAssuredMinor: number | null;
  premiumAmountMinor: number;
  premiumFrequency: string;
  startDate: string;
  renewalDate: string | null;
  notes: string | null;
  is80cEligible: boolean;
  is80dEligible: boolean;
  recurringRuleId: number | null;
}

interface InsuranceFormProps {
  recurringRules: { id: number; note: string | null }[];
  onSuccess?: () => void;
  policy?: InsurancePolicyFormData;
}

export function InsuranceForm({ recurringRules, onSuccess, policy }: InsuranceFormProps) {
  const isEdit = !!policy;
  const action = isEdit ? editInsurancePolicyAction : addInsurancePolicyAction;
  const initialState: ActionState | AddInsurancePolicyState = {};
  const [state, formAction, isPending] = useActionState(action, initialState);

  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && !isPending && !state.error) onSuccess?.();
    wasPending.current = isPending;
  }, [isPending, state.error, onSuccess]);

  return (
    <form action={formAction} className="grid grid-cols-1 items-start gap-4 sm:grid-cols-4">
      {isEdit && <input type="hidden" name="id" value={policy.id} />}

      <FormField label="Type" htmlFor="insuranceType">
        <select
          id="insuranceType"
          name="type"
          defaultValue={policy?.type ?? "life"}
          className="h-8 rounded-md border border-input bg-background px-3 text-sm"
        >
          {INSURANCE_TYPES.map((t) => (
            <option key={t} value={t}>
              {t[0].toUpperCase() + t.slice(1)}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label="Provider" htmlFor="provider" required>
        <Input type="text" name="provider" id="provider" required defaultValue={policy?.provider} />
      </FormField>
      <FormField label="Policy name" htmlFor="insuranceName" required>
        <Input type="text" name="name" id="insuranceName" required defaultValue={policy?.name} />
      </FormField>
      <FormField label="Policy number" htmlFor="policyNumber" hint="Optional">
        <Input
          type="text"
          name="policyNumber"
          id="policyNumber"
          defaultValue={policy?.policyNumber ?? undefined}
        />
      </FormField>

      <FormField label="Sum assured" htmlFor="sumAssured" hint="Optional">
        <Input
          type="number"
          step="any"
          name="sumAssured"
          id="sumAssured"
          className="tabular-nums"
          defaultValue={policy?.sumAssuredMinor != null ? policy.sumAssuredMinor / 100 : undefined}
        />
      </FormField>
      <FormField label="Premium amount" htmlFor="premiumAmount" required>
        <Input
          type="number"
          step="any"
          name="premiumAmount"
          id="premiumAmount"
          required
          className="tabular-nums"
          defaultValue={policy ? policy.premiumAmountMinor / 100 : undefined}
        />
      </FormField>
      <FormField label="Premium frequency" htmlFor="premiumFrequency">
        <select
          id="premiumFrequency"
          name="premiumFrequency"
          defaultValue={policy?.premiumFrequency ?? "monthly"}
          className="h-8 rounded-md border border-input bg-background px-3 text-sm"
        >
          {RECURRING_FREQUENCIES.map((f) => (
            <option key={f} value={f}>
              {f[0].toUpperCase() + f.slice(1).replace("_", "-")}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label="Start date" htmlFor="insuranceStartDate" required>
        <Input
          type="date"
          name="startDate"
          id="insuranceStartDate"
          required
          defaultValue={policy?.startDate ?? todayIso()}
        />
      </FormField>

      <FormField label="Renewal date" htmlFor="renewalDate" hint="Optional">
        <Input
          type="date"
          name="renewalDate"
          id="renewalDate"
          defaultValue={policy?.renewalDate ?? undefined}
        />
      </FormField>
      <FormField label="Track premium via" htmlFor="recurringRuleId">
        <select
          id="recurringRuleId"
          name="recurringRuleId"
          defaultValue={policy?.recurringRuleId ?? ""}
          className="h-8 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="">Not tracked</option>
          {recurringRules.map((r) => (
            <option key={r.id} value={r.id}>
              {r.note ?? `Rule #${r.id}`}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label="Notes" htmlFor="insuranceNotes" hint="Optional">
        <Input
          type="text"
          name="notes"
          id="insuranceNotes"
          defaultValue={policy?.notes ?? undefined}
        />
      </FormField>

      <FormFieldAction label="80C eligible">
        <div className="flex h-8 items-center gap-2">
          <input
            type="checkbox"
            name="is80cEligible"
            id="is80cEligible"
            className="size-4"
            defaultChecked={policy?.is80cEligible}
          />
          <label htmlFor="is80cEligible" className="text-sm font-medium">
            80C eligible
          </label>
        </div>
      </FormFieldAction>
      <FormFieldAction label="80D eligible">
        <div className="flex h-8 items-center gap-2">
          <input
            type="checkbox"
            name="is80dEligible"
            id="is80dEligible"
            className="size-4"
            defaultChecked={policy?.is80dEligible}
          />
          <label htmlFor="is80dEligible" className="text-sm font-medium">
            80D eligible
          </label>
        </div>
      </FormFieldAction>

      <FormFieldAction label={isEdit ? "Save" : "Add policy"}>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : isEdit ? "Save" : "Add policy"}
        </Button>
      </FormFieldAction>

      {state.error && (
        <p role="alert" className="text-sm text-destructive sm:col-span-4">
          {state.error}
        </p>
      )}
    </form>
  );
}
