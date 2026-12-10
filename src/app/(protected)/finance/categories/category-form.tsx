"use client";

import { addCategoryAction, editCategoryAction } from "@/modules/finance/actions/domain/categories";
import type { ActionState } from "@/modules/core/action/types";
import type { CategoryType } from "@/modules/finance/contracts";
import { useActionSuccess } from "@/lib/use-action-success";
import { FormNotice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { useSafeActionState } from "@/lib/use-safe-action-state";

export interface CategoryFormData {
  id: number;
  name: string;
  type: CategoryType;
}

export function CategoryForm({
  onSuccess,
  category,
}: {
  onSuccess?: () => void;
  category?: CategoryFormData;
}) {
  const isEdit = !!category;
  const initialState: ActionState = {};
  const [state, formAction, isPending] = useSafeActionState(
    isEdit ? editCategoryAction : addCategoryAction,
    initialState,
  );
  useActionSuccess(state, () => onSuccess?.());

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {isEdit && <input type="hidden" name="id" value={category.id} />}

      <FormField label="Name" htmlFor="categoryName" required error={state.fieldErrors?.name?.[0]}>
        <Input
          type="text"
          name="name"
          required
          defaultValue={state.values?.name ?? category?.name}
        />
      </FormField>
      <FormField label="Type" htmlFor="categoryType">
        <NativeSelectField defaultValue={state.values?.type ?? category?.type ?? "expense"} />
      </FormField>
      <FormNotice error={state.error} />
      <Button type="submit" loading={isPending} className="self-end">
        {isEdit ? "Save" : "Add category"}
      </Button>
    </form>
  );
}

/** FormField hands `id` and the aria wiring to its child, which must reach the `<NativeSelect>`. */
function NativeSelectField(props: React.ComponentProps<"select">) {
  return (
    <NativeSelect name="type" {...props}>
      <option value="expense">Expense</option>
      <option value="income">Income</option>
    </NativeSelect>
  );
}
