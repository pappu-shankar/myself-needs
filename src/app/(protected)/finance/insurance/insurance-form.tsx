"use client";

import { todayIso } from "@/lib/dates";
import {
  addInsurancePolicyAction,
  editInsurancePolicyAction,
} from "@/modules/finance/actions/domain/insurance";
import type { ActionState } from "@/modules/core/action/types";
import { INSURANCE_TYPES, RECURRING_FREQUENCIES } from "@/modules/finance/contracts";
import { useActionSuccess } from "@/lib/use-action-success";
import { FormNotice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Choice } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/native-select";
import { toMajor } from "@/lib/format";
import { useSafeActionState } from "@/lib/use-safe-action-state";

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
  const initialState: ActionState = {};
  const [state, formAction, isPending] = useSafeActionState(action, initialState);

  useActionSuccess(state, () => onSuccess?.());

  return (
    <form action={formAction} className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
      {isEdit && <input type="hidden" name="id" value={policy.id} />}

      <FormField label="Type" htmlFor="insuranceType">
        <NativeSelect id="insuranceType" name="type" defaultValue={policy?.type ?? "life"}>
          {INSURANCE_TYPES.map((t) => (
            <option key={t} value={t}>
              {t[0].toUpperCase() + t.slice(1)}
            </option>
          ))}
        </NativeSelect>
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
          defaultValue={
            policy?.sumAssuredMinor != null
              ? toMajor(policy.sumAssuredMinor, policy.currency)
              : undefined
          }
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
          defaultValue={policy ? toMajor(policy.premiumAmountMinor, policy.currency) : undefined}
        />
      </FormField>
      <FormField label="Premium frequency" htmlFor="premiumFrequency">
        <NativeSelect
          id="premiumFrequency"
          name="premiumFrequency"
          defaultValue={policy?.premiumFrequency ?? "monthly"}
        >
          {RECURRING_FREQUENCIES.map((f) => (
            <option key={f} value={f}>
              {f[0].toUpperCase() + f.slice(1).replace("_", "-")}
            </option>
          ))}
        </NativeSelect>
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
        <NativeSelect
          id="recurringRuleId"
          name="recurringRuleId"
          defaultValue={policy?.recurringRuleId ?? ""}
        >
          <option value="">Not tracked</option>
          {recurringRules.map((r) => (
            <option key={r.id} value={r.id}>
              {r.note ?? `Rule #${r.id}`}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label="Notes" htmlFor="insuranceNotes" hint="Optional">
        <Input
          type="text"
          name="notes"
          id="insuranceNotes"
          defaultValue={policy?.notes ?? undefined}
        />
      </FormField>

      <Choice name="is80cEligible" label="80C eligible" defaultChecked={policy?.is80cEligible} />
      <Choice name="is80dEligible" label="80D eligible" defaultChecked={policy?.is80dEligible} />

      <FormNotice error={state.error} className="sm:col-span-2" />
      <Button
        type="submit"
        loading={isPending}
        className="self-end sm:col-span-2 sm:justify-self-end"
      >
        {isEdit ? "Save" : "Add policy"}
      </Button>
    </form>
  );
}
