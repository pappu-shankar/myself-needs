"use client";

import { todayIso } from "@/lib/dates";
import { addBudgetAction, type AddBudgetState } from "@/modules/finance/actions/domain/budgets";
import { useActionSuccess } from "@/lib/use-action-success";
import { FormNotice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/native-select";
import { useSafeActionState } from "@/lib/use-safe-action-state";

const initialState: AddBudgetState = {};

interface BudgetFormProps {
  categories: { id: number; name: string }[];
  onSuccess?: () => void;
}

export function BudgetForm({ categories, onSuccess }: BudgetFormProps) {
  const [state, formAction, isPending] = useSafeActionState(addBudgetAction, initialState);
  useActionSuccess(state, () => onSuccess?.());

  return (
    <form action={formAction} className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
      <FormField label="Category" htmlFor="budgetCategoryId" className="sm:col-span-2">
        <NativeSelect name="categoryId" required>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label="Monthly limit" htmlFor="monthlyLimit">
        <Input
          type="number"
          step="any"
          min="0"
          name="monthlyLimit"
          required
          className="tabular-nums"
        />
      </FormField>
      <FormField label="Effective from" htmlFor="effectiveFrom">
        <Input type="date" name="effectiveFrom" required defaultValue={todayIso()} />
      </FormField>
      <FormNotice error={state.error} className="sm:col-span-2" />
      <Button
        type="submit"
        loading={isPending}
        disabled={categories.length === 0}
        className="self-end sm:col-span-2 sm:justify-self-end"
      >
        Add budget
      </Button>
    </form>
  );
}
