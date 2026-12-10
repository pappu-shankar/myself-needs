"use client";

import {
  addSchemeTemplateAction,
  type AddSchemeTemplateState,
} from "@/modules/finance/actions/domain/scheme-templates";
import { useActionSuccess } from "@/lib/use-action-success";
import { FormNotice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { useSafeActionState } from "@/lib/use-safe-action-state";

const initialState: AddSchemeTemplateState = {};

export function SchemeTemplateForm({ onSuccess }: { onSuccess?: () => void } = {}) {
  const [state, formAction, isPending] = useSafeActionState(addSchemeTemplateAction, initialState);
  useActionSuccess(state, () => onSuccess?.());

  return (
    <form action={formAction} className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
      <FormField label="Name" htmlFor="schemeName" required error={state.fieldErrors?.name?.[0]}>
        <Input type="text" name="name" required />
      </FormField>
      <FormField label="Lock-in (months)" htmlFor="lockInMonths" hint="Optional">
        <Input type="number" name="lockInMonths" className="tabular-nums" />
      </FormField>
      <FormField label="Interest rate %" htmlFor="schemeInterestRate" hint="Optional">
        <Input type="number" step="any" name="interestRate" className="tabular-nums" />
      </FormField>
      <FormField label="Notes" htmlFor="schemeNotes" hint="Optional">
        <Input type="text" name="notes" />
      </FormField>
      <FormNotice error={state.fieldErrors ? undefined : state.error} className="sm:col-span-2" />
      <Button type="submit" loading={isPending} className="sm:col-span-2 sm:justify-self-end">
        Add scheme template
      </Button>
    </form>
  );
}
