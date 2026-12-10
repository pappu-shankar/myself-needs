"use client";

import { useState } from "react";
// Import directly from actions/, not the module's index.ts barrel — see
// docs/architecture/system-design.md.
import { addProjectAction, updateProjectAction } from "@/modules/house/actions/projects";
import type { ActionState } from "@/modules/core/action/types";
import { useActionSuccess } from "@/lib/use-action-success";
import { ROOF_TYPES, type RoofType } from "@/modules/house/contracts";
import { Button } from "@/components/ui/button";
import { FormNotice } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { FormField, FormFieldAction } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/native-select";
import { useSafeActionState } from "@/lib/use-safe-action-state";

const initialState: ActionState = {};

const ROOF_LABELS: Record<RoofType, string> = {
  flat: "Flat",
  gabled: "Gabled",
  hip: "Hip",
};

export interface ProjectFormValues {
  id: number;
  name: string;
  notes: string | null;
  roofType: RoofType;
  roofPitchDegrees: number | null;
}

export function ProjectForm({
  project,
  onSuccess,
}: {
  project?: ProjectFormValues;
  onSuccess?: () => void;
}) {
  const action = project ? updateProjectAction : addProjectAction;
  const [state, formAction, isPending] = useSafeActionState(action, initialState);
  // Captured once on mount — see room-form.tsx for why.
  const [initial] = useState(project);
  const [roofType, setRoofType] = useState<RoofType>(initial?.roofType ?? "gabled");

  useActionSuccess(state, () => onSuccess?.());

  return (
    <form action={formAction} className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <FormField label="Name" htmlFor="projectName">
        <Input type="text" name="name" id="projectName" defaultValue={initial?.name} required />
      </FormField>
      <FormField label="Roof type" htmlFor="roofType">
        <NativeSelect
          name="roofType"
          id="roofType"
          value={roofType}
          onChange={(e) => setRoofType(e.target.value as RoofType)}
        >
          {ROOF_TYPES.map((t) => (
            <option key={t} value={t}>
              {ROOF_LABELS[t]}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      {roofType !== "flat" && (
        <FormField label="Roof pitch (degrees)" htmlFor="roofPitchDegrees" hint="Optional">
          <Input
            type="number"
            step="any"
            name="roofPitchDegrees"
            id="roofPitchDegrees"
            defaultValue={initial?.roofPitchDegrees ?? undefined}
            className="tabular-nums"
          />
        </FormField>
      )}
      <FormField label="Notes" htmlFor="projectNotes" hint="Optional" className="sm:col-span-2">
        <Input
          type="text"
          name="notes"
          id="projectNotes"
          defaultValue={initial?.notes ?? undefined}
        />
      </FormField>
      <FormFieldAction label={project ? "Save changes" : "Add project"}>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : project ? "Save changes" : "Add project"}
        </Button>
      </FormFieldAction>
      <FormNotice error={state.error} className="sm:col-span-2" />
    </form>
  );
}
