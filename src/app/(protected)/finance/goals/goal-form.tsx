"use client";

import { useActionState, useEffect, useRef } from "react";
import { addGoalAction, editGoalAction } from "@/modules/finance/actions/domain/goals";
import type { ActionState } from "@/modules/core/action/types";
import { GOAL_KINDS, GOAL_PRIORITIES } from "@/modules/finance/contracts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField, FormFieldAction } from "@/components/ui/form-field";

const KIND_LABELS: Record<(typeof GOAL_KINDS)[number], string> = {
  retirement: "Retirement",
  education: "Education",
  home: "Home",
  emergency_fund: "Emergency fund",
  vehicle: "Vehicle",
  travel: "Travel",
  other: "Other",
};

const PRIORITY_LABELS: Record<(typeof GOAL_PRIORITIES)[number], string> = {
  essential: "Essential",
  important: "Important",
  lifestyle: "Lifestyle",
};

export interface GoalFormData {
  id: number;
  name: string;
  kind: (typeof GOAL_KINDS)[number];
  targetAmountMinor: number;
  currency: string;
  targetDate: string | null;
  priority: (typeof GOAL_PRIORITIES)[number];
  notes: string | null;
}

interface GoalFormProps {
  onSuccess?: () => void;
  goal?: GoalFormData;
}

export function GoalForm({ onSuccess, goal }: GoalFormProps) {
  const isEdit = !!goal;
  const action = isEdit ? editGoalAction : addGoalAction;
  const initialState: ActionState = {};
  const [state, formAction, isPending] = useActionState(action, initialState);

  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && !isPending && !state.error) onSuccess?.();
    wasPending.current = isPending;
  }, [isPending, state.error, onSuccess]);

  return (
    <form action={formAction} className="grid grid-cols-1 items-start gap-4 sm:grid-cols-4">
      {isEdit && <input type="hidden" name="id" value={goal.id} />}

      <FormField label="Name" htmlFor="name" required className="sm:col-span-2">
        <Input type="text" name="name" required defaultValue={goal?.name} />
      </FormField>

      <FormField label="Kind" htmlFor="kind">
        <select
          id="kind"
          name="kind"
          defaultValue={goal?.kind ?? "other"}
          className="h-8 rounded-md border border-input bg-background px-3 text-sm"
        >
          {GOAL_KINDS.map((k) => (
            <option key={k} value={k}>
              {KIND_LABELS[k]}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Priority" htmlFor="priority">
        <select
          id="priority"
          name="priority"
          defaultValue={goal?.priority ?? "important"}
          className="h-8 rounded-md border border-input bg-background px-3 text-sm"
        >
          {GOAL_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {PRIORITY_LABELS[p]}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Target amount" htmlFor="targetAmount" required>
        <Input
          type="number"
          step="any"
          name="targetAmount"
          required
          defaultValue={goal ? goal.targetAmountMinor / 100 : undefined}
          className="tabular-nums"
        />
      </FormField>

      <FormField label="Target date" htmlFor="targetDate">
        <Input type="date" name="targetDate" defaultValue={goal?.targetDate ?? undefined} />
      </FormField>

      <FormField label="Notes" htmlFor="notes" className="sm:col-span-2">
        <Input type="text" name="notes" defaultValue={goal?.notes ?? undefined} />
      </FormField>

      <FormFieldAction label={isEdit ? "Save" : "Add goal"}>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : isEdit ? "Save" : "Add goal"}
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
