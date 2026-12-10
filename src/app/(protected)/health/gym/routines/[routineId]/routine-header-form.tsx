"use client";

import { useState } from "react";
import {
  updateRoutineAction,
  type UpdateRoutineState,
} from "@/modules/health/actions/gym/routines";
import {
  POLICY_DESCRIPTIONS,
  POLICY_LABELS,
  PROGRESSION_POLICIES,
  type ProgressionPolicy,
} from "@/modules/health/contracts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { useSafeActionState } from "@/lib/use-safe-action-state";

const initialState: UpdateRoutineState = {};

interface RoutineHeaderFormProps {
  id: number;
  name: string;
  notes: string | null;
  progressionPolicy: ProgressionPolicy;
}

/** Name, notes and the routine-wide default progression rule. */
export function RoutineHeaderForm({ id, name, notes, progressionPolicy }: RoutineHeaderFormProps) {
  const [state, formAction, pending] = useSafeActionState(updateRoutineAction, initialState);
  const [policy, setPolicy] = useState(progressionPolicy);

  return (
    <form action={formAction} className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
      <input type="hidden" name="id" value={id} />
      <FormField label="Name" htmlFor="routine-name" error={state.fieldErrors?.name?.[0]}>
        <Input name="name" required maxLength={100} defaultValue={state.values?.name ?? name} />
      </FormField>
      <FormField
        label="Default progression rule"
        htmlFor="routine-policy"
        hint="Exercises follow this unless they set their own rule."
      >
        <NativeSelect
          name="progressionPolicy"
          value={policy}
          onChange={(e) => setPolicy(e.target.value as ProgressionPolicy)}
        >
          {PROGRESSION_POLICIES.filter((p) => p !== "time").map((p) => (
            <option key={p} value={p}>
              {POLICY_LABELS[p]}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <p className="text-sm text-muted-foreground sm:col-span-2" aria-live="polite">
        {POLICY_DESCRIPTIONS[policy]}
      </p>
      <FormField
        label="Notes"
        htmlFor="routine-notes"
        className="sm:col-span-2"
        error={state.fieldErrors?.notes?.[0]}
      >
        <Textarea
          name="notes"
          rows={2}
          maxLength={1000}
          defaultValue={state.values?.notes ?? notes ?? ""}
        />
      </FormField>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <Button type="submit" variant="default" disabled={pending}>
          {pending ? "Saving…" : "Save routine"}
        </Button>
        {state.ok && (
          <span role="status" className="text-sm">
            Saved.
          </span>
        )}
        {state.error && !state.fieldErrors && (
          <span role="alert" className="text-sm text-destructive">
            {state.error}
          </span>
        )}
      </div>
    </form>
  );
}
