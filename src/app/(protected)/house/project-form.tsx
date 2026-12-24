"use client";

import { useState } from "react";
import {
  RecordForm,
  RecordFormFooter,
  NumberField,
  NotesField,
  useRecordForm,
} from "./_components/record-form";
// Import directly from actions/, not the module's index.ts barrel — see
// docs/architecture/system-design.md.
import { addProjectAction, updateProjectAction } from "@/modules/house/actions/projects";
import { ROOF_TYPES, type RoofType } from "@/modules/house/contracts";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/native-select";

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
  const { initial, state, formAction, isPending, editing } = useRecordForm(
    project,
    { add: addProjectAction, update: updateProjectAction },
    onSuccess,
  );
  const [roofType, setRoofType] = useState<RoofType>(initial?.roofType ?? "gabled");

  return (
    <RecordForm action={formAction} id={initial?.id}>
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
        <NumberField
          label="Roof pitch (degrees)"
          id="roofPitchDegrees"
          name="roofPitchDegrees"
          defaultValue={initial?.roofPitchDegrees}
          hint="Optional"
        />
      )}
      <NotesField id="projectNotes" defaultValue={initial?.notes} />
      <RecordFormFooter
        editing={editing}
        addLabel="Add project"
        isPending={isPending}
        error={state.error}
      />
    </RecordForm>
  );
}
