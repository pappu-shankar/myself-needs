"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  addCategoryAction,
  editCategoryAction,
  type AddCategoryState,
} from "@/modules/finance/actions/domain/categories";
import type { ActionState } from "@/modules/core/action/types";
import type { CategoryType } from "@/modules/finance/contracts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField, FormFieldAction } from "@/components/ui/form-field";

export interface CategoryFormData {
  id: number;
  name: string;
  type: CategoryType;
}

interface CategoryFormProps {
  onSuccess?: () => void;
  category?: CategoryFormData;
}

export function CategoryForm({ onSuccess, category }: CategoryFormProps) {
  const isEdit = !!category;
  const action = isEdit ? editCategoryAction : addCategoryAction;
  const initialState: ActionState | AddCategoryState = {};
  const [state, formAction, isPending] = useActionState(action, initialState);

  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && !isPending && !state.error) onSuccess?.();
    wasPending.current = isPending;
  }, [isPending, state.error, onSuccess]);

  return (
    <form action={formAction} className="grid grid-cols-1 items-start gap-4 sm:grid-cols-3">
      {isEdit && <input type="hidden" name="id" value={category.id} />}

      <FormField label="Name" htmlFor="categoryName" required>
        <Input type="text" name="name" id="categoryName" required defaultValue={category?.name} />
      </FormField>
      <FormField label="Type" htmlFor="categoryType">
        <select
          id="categoryType"
          name="type"
          defaultValue={category?.type ?? "expense"}
          className="h-8 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>
      </FormField>
      <FormFieldAction label={isEdit ? "Save" : "Add category"}>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : isEdit ? "Save" : "Add category"}
        </Button>
      </FormFieldAction>
      {state.error && (
        <p role="alert" className="text-sm text-destructive sm:col-span-3">
          {state.error}
        </p>
      )}
    </form>
  );
}
