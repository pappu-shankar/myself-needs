"use client";

import { useState } from "react";
// Import directly from actions.ts, not the module's index.ts barrel — see
// docs/architecture/system-design.md.
import { addGoalAction, type AddGoalState } from "@/modules/plans/actions/goals";
import {
  GOAL_TYPES,
  GOAL_PRIORITIES,
  type GoalType,
  type GoalPriority,
} from "@/modules/plans/contracts";
import { keepFormValues } from "@/lib/keep-form-values";
import { useActionSuccess } from "@/lib/use-action-success";
import { FormNotice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/native-select";
import { useSafeActionState } from "@/lib/use-safe-action-state";

const initialState: AddGoalState = {};

const TYPE_LABELS: Record<GoalType, string> = {
  financial: "Financial",
  other: "Non-financial",
};

const PRIORITY_LABELS: Record<GoalPriority, string> = {
  must_have: "Must have",
  important: "Important",
  aspirational: "Aspirational",
};

/** The currencies a goal can be set in, as the page composes them from finance. */
export interface GoalCurrencies {
  baseCurrency: string;
  currencies: readonly string[];
}

export function GoalForm({
  baseCurrency,
  currencies,
  onSuccess,
}: GoalCurrencies & { onSuccess?: () => void }) {
  const [state, formAction, isPending] = useSafeActionState(addGoalAction, initialState);
  const [type, setType] = useState<GoalType>("other");
  const [currency, setCurrency] = useState(baseCurrency);
  useActionSuccess(state, () => onSuccess?.());

  return (
    <form ref={keepFormValues} action={formAction} className="flex flex-col gap-4">
      <FormField label="Name" htmlFor="goalName" required error={state.fieldErrors?.name?.[0]}>
        <Input type="text" name="name" required defaultValue={state.values?.name} />
      </FormField>

      <FormField label="Type" htmlFor="goalType">
        <NativeSelect
          name="type"
          value={type}
          onChange={(e) => setType(e.target.value as GoalType)}
        >
          {GOAL_TYPES.map((t) => (
            <option key={t} value={t}>
              {TYPE_LABELS[t]}
            </option>
          ))}
        </NativeSelect>
      </FormField>

      <FormField label="Priority" htmlFor="goalPriority">
        <NativeSelect name="priority" defaultValue={state.values?.priority ?? "important"}>
          {GOAL_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {PRIORITY_LABELS[p]}
            </option>
          ))}
        </NativeSelect>
      </FormField>

      <FormField label="Target date" htmlFor="targetDate" hint="Optional">
        <Input type="date" name="targetDate" defaultValue={state.values?.targetDate} />
      </FormField>

      {/* Entered in the major unit — the action converts it to the stored
          integer minor amount. `step` matches the two-decimal limit the
          validator enforces, so the browser rejects 1.005 rather than letting
          the server round it away. */}
      {type === "financial" && (
        <>
          <FormField
            label="Currency"
            htmlFor="goalCurrency"
            error={state.fieldErrors?.currency?.[0]}
          >
            <NativeSelect
              name="currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              {currencies.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Target amount" htmlFor="targetAmount" hint={`Optional, in ${currency}`}>
            <Input
              type="number"
              step="0.01"
              min="0"
              name="targetAmount"
              className="tabular-nums"
              defaultValue={state.values?.targetAmount}
            />
          </FormField>
        </>
      )}

      <FormField label="Note" htmlFor="goalNote" hint="Optional">
        <Input type="text" name="note" defaultValue={state.values?.note} />
      </FormField>

      <FormNotice error={state.error} />
      <Button type="submit" loading={isPending} className="self-end">
        Add goal
      </Button>
    </form>
  );
}
