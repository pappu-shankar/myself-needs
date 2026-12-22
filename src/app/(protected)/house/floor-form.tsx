"use client";

import {
  RecordForm,
  RecordFormFooter,
  NumberField,
  useRecordForm,
} from "./_components/record-form";
import { addFloorAction, updateFloorAction } from "@/modules/house/actions/floors";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";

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
  const { initial, state, formAction, isPending, editing } = useRecordForm(
    floor,
    { add: addFloorAction, update: updateFloorAction },
    onSuccess,
  );

  return (
    <RecordForm
      action={formAction}
      id={initial?.id}
      parent={{ name: "projectId", value: projectId }}
    >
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
      <NumberField
        label="Level"
        id="floorLevel"
        name="level"
        defaultValue={initial?.level ?? 0}
        hint="0 = ground, negative = basement, positive = upper"
        required
        integer
      />
      <NumberField
        label="Wall height (m)"
        id="floorHeight"
        name="floorHeight"
        defaultValue={initial?.floorHeight ?? 3}
        required
      />
      <RecordFormFooter
        editing={editing}
        addLabel="Add floor"
        isPending={isPending}
        error={state.error}
      />
    </RecordForm>
  );
}
