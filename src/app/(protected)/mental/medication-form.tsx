"use client";

import { todayIso } from "@/lib/dates";
import { useActionSuccess } from "@/lib/use-action-success";
// Import directly from actions.ts, not the module's index.ts barrel — see
// docs/architecture/system-design.md.
import { addMedicationAction, type AddMedicationState } from "@/modules/mental/actions/medications";
import { FormNotice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { useSafeActionState } from "@/lib/use-safe-action-state";

const initialState: AddMedicationState = {};

export function MedicationForm({ onSuccess }: { onSuccess?: () => void }) {
  const [state, formAction, isPending] = useSafeActionState(addMedicationAction, initialState);
  useActionSuccess(state, () => onSuccess?.());

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <FormField label="Name" htmlFor="medName" required error={state.fieldErrors?.name?.[0]}>
        <Input type="text" name="name" required defaultValue={state.values?.name} />
      </FormField>
      <FormField label="Dosage" htmlFor="medDosage" hint="Optional">
        <Input
          type="text"
          name="dosage"
          placeholder="e.g. 50mg"
          defaultValue={state.values?.dosage}
        />
      </FormField>
      <FormField
        label="Frequency"
        htmlFor="medFrequency"
        hint="Optional — a note for reference, not a reminder schedule"
      >
        <Input
          type="text"
          name="frequency"
          placeholder="e.g. once daily"
          defaultValue={state.values?.frequency}
        />
      </FormField>
      <FormField label="Start date" htmlFor="medStartDate" required>
        <Input
          type="date"
          name="startDate"
          required
          defaultValue={state.values?.startDate ?? todayIso()}
        />
      </FormField>
      <FormField label="End date" htmlFor="medEndDate" hint="Optional">
        <Input type="date" name="endDate" defaultValue={state.values?.endDate} />
      </FormField>
      <FormNotice error={state.error} />
      <Button type="submit" loading={isPending} className="self-end">
        Add medication
      </Button>
    </form>
  );
}
