"use client";

import { useState } from "react";
import { addFloorAction, updateFloorAction } from "@/modules/house/actions/floors";
import type { ActionState } from "@/modules/core/action/types";
import { useActionSuccess } from "@/lib/use-action-success";
import { Button } from "@/components/ui/button";
import { FormNotice } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { FormField, FormFieldAction } from "@/components/ui/form-field";
import { useSafeActionState } from "@/lib/use-safe-action-state";

const initialState: ActionState = {};

export interface FloorFormValues {
  id: number;
  name: string;
  level: number;
  floorHeight: number;
}

export function FloorForm({
  projectId,
  floor,
  onSuccess,
}: {
  projectId: number;
  floor?: FloorFormValues;
  onSuccess?: () => void;
}) {
  const action = floor ? updateFloorAction : addFloorAction;
  const [state, formAction, isPending] = useSafeActionState(action, initialState);
  // Captured once on mount — see room-form.tsx for why.
  const [initial] = useState(floor);

  useActionSuccess(state, () => onSuccess?.());

  return (
    <form action={formAction} className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="projectId" value={projectId} />
      <FormField label="Name" htmlFor="floorName">
        <Input
          type="text"
          name="name"
          id="floorName"
          defaultValue={initial?.name}
          placeholder="e.g. Ground floor"
          required
        />
      </FormField>
      <FormField
        label="Level"
        htmlFor="floorLevel"
        hint="0 = ground, negative = basement, positive = upper"
      >
        <Input
          type="number"
          name="level"
          id="floorLevel"
          defaultValue={initial?.level ?? 0}
          className="tabular-nums"
          required
        />
      </FormField>
      <FormField label="Wall height (m)" htmlFor="floorHeight">
        <Input
          type="number"
          step="any"
          name="floorHeight"
          id="floorHeight"
          defaultValue={initial?.floorHeight ?? 3}
          className="tabular-nums"
          required
        />
      </FormField>
      <FormFieldAction label={floor ? "Save changes" : "Add floor"}>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : floor ? "Save changes" : "Add floor"}
        </Button>
      </FormFieldAction>
      <FormNotice error={state.error} className="sm:col-span-2" />
    </form>
  );
}
