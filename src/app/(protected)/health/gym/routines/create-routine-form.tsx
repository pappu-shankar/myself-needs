"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";
import {
  createRoutineAction,
  type CreateRoutineState,
} from "@/modules/health/actions/gym/routines";
import { PROGRESSION_POLICIES, POLICY_LABELS } from "@/modules/health/contracts";
import { useActionSuccess } from "@/lib/use-action-success";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AddRecordDialog } from "@/components/patterns/add-record-dialog";
import { FormField } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/native-select";
import { useSafeActionState } from "@/lib/use-safe-action-state";

const initialState: CreateRoutineState = {};

/** The "New routine" button and its dialog; creating opens the routine's editor. */
export function AddRoutine() {
  return (
    <AddRecordDialog
      label="New routine"
      title="New routine"
      description="Creates an empty routine and opens its editor."
    >
      {(close) => <CreateRoutineForm onCreated={close} />}
    </AddRecordDialog>
  );
}

function CreateRoutineForm({ onCreated }: { onCreated: () => void }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useSafeActionState(createRoutineAction, initialState);

  useActionSuccess(state, (data) => {
    formRef.current?.reset();
    onCreated();
    if (data) router.push(`/health/gym/routines/${data.id}`);
  });

  return (
    <form ref={formRef} action={formAction} className="grid grid-cols-1 items-start gap-4">
      <FormField
        label="Routine name"
        htmlFor="new-routine-name"
        error={state.fieldErrors?.name?.[0]}
      >
        <Input
          name="name"
          required
          maxLength={100}
          placeholder="Push day"
          defaultValue={state.values?.name}
        />
      </FormField>
      <FormField label="Default progression rule" htmlFor="new-routine-policy">
        <NativeSelect
          name="progressionPolicy"
          defaultValue={state.values?.progressionPolicy ?? "double"}
        >
          {PROGRESSION_POLICIES.filter((p) => p !== "time").map((p) => (
            <option key={p} value={p}>
              {POLICY_LABELS[p]}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <Button type="submit" disabled={pending}>
        {pending ? "Creating…" : "Create routine"}
      </Button>
      {state.error && !state.fieldErrors?.name && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
    </form>
  );
}
