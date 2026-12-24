"use client";

import { addGoalAction, editGoalAction } from "@/modules/finance/actions/domain/goals";
import type { ActionState } from "@/modules/core/action/types";
import { GOAL_KINDS, GOAL_PRIORITIES } from "@/modules/finance/contracts";
import { useActionSuccess } from "@/lib/use-action-success";
import { FormNotice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/native-select";
import { toMajor } from "@/lib/format";
import { useSafeActionState } from "@/lib/use-safe-action-state";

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
  const [state, formAction, isPending] = useSafeActionState(action, initialState);

  useActionSuccess(state, () => onSuccess?.());

  return (
    <form action={formAction} className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
      {isEdit && <input type="hidden" name="id" value={goal.id} />}

      <FormField label="Name" htmlFor="name" required className="sm:col-span-2">
        <Input type="text" name="name" required defaultValue={goal?.name} />
      </FormField>

      <FormField label="Kind" htmlFor="kind">
        <NativeSelect id="kind" name="kind" defaultValue={goal?.kind ?? "other"}>
          {GOAL_KINDS.map((k) => (
            <option key={k} value={k}>
              {KIND_LABELS[k]}
            </option>
          ))}
        </NativeSelect>
      </FormField>

      <FormField label="Priority" htmlFor="priority">
        <NativeSelect id="priority" name="priority" defaultValue={goal?.priority ?? "important"}>
          {GOAL_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {PRIORITY_LABELS[p]}
            </option>
          ))}
        </NativeSelect>
      </FormField>

      <FormField label="Target amount" htmlFor="targetAmount" required>
        <Input
          type="number"
          step="any"
          name="targetAmount"
          required
          defaultValue={goal ? toMajor(goal.targetAmountMinor, goal.currency) : undefined}
          className="tabular-nums"
        />
      </FormField>

      <FormField label="Target date" htmlFor="targetDate">
        <Input type="date" name="targetDate" defaultValue={goal?.targetDate ?? undefined} />
      </FormField>

      <FormField label="Notes" htmlFor="notes" className="sm:col-span-2">
        <Input type="text" name="notes" defaultValue={goal?.notes ?? undefined} />
      </FormField>

      <FormNotice error={state.error} className="sm:col-span-2" />
      <Button
        type="submit"
        loading={isPending}
        className="self-end sm:col-span-2 sm:justify-self-end"
      >
        {isEdit ? "Save" : "Add goal"}
      </Button>
    </form>
  );
}
