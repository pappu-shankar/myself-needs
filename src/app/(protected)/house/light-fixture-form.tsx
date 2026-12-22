"use client";

import {
  RecordForm,
  RecordFormFooter,
  NumberField,
  PositionFields,
  NotesField,
  useRecordForm,
} from "./_components/record-form";
import {
  addLightFixtureAction,
  updateLightFixtureAction,
} from "@/modules/house/actions/light-fixtures";
import { LIGHT_FIXTURE_TYPES, type LightFixtureType } from "@/modules/house/contracts";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { ColorSwatchPicker } from "@/components/ui/color-swatch-picker";
import { NativeSelect } from "@/components/ui/native-select";

const TYPE_LABELS: Record<LightFixtureType, string> = {
  ceiling: "Ceiling",
  wall: "Wall",
  pendant: "Pendant",
  floor_lamp: "Floor lamp",
};

export interface LightFixtureFormValues {
  id: number;
  name: string;
  type: LightFixtureType;
  x: number;
  z: number;
  height: number | null;
  color: string | null;
  intensity: number | null;
  notes: string | null;
}

export function LightFixtureForm({
  roomId,
  lightFixture,
  onSuccess,
}: {
  roomId: number;
  lightFixture?: LightFixtureFormValues;
  onSuccess?: () => void;
}) {
  const { initial, state, formAction, isPending, editing } = useRecordForm(
    lightFixture,
    { add: addLightFixtureAction, update: updateLightFixtureAction },
    onSuccess,
  );

  return (
    <RecordForm action={formAction} id={initial?.id} parent={{ name: "roomId", value: roomId }}>
      <FormField label="Name" htmlFor="lightFixtureName">
        <Input
          type="text"
          name="name"
          id="lightFixtureName"
          defaultValue={initial?.name}
          required
        />
      </FormField>
      <FormField label="Type" htmlFor="lightFixtureType">
        <NativeSelect name="type" id="lightFixtureType" defaultValue={initial?.type ?? "ceiling"}>
          {LIGHT_FIXTURE_TYPES.map((t) => (
            <option key={t} value={t}>
              {TYPE_LABELS[t]}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <NumberField
        label="Height (m)"
        id="lightFixtureHeight"
        name="height"
        defaultValue={initial?.height}
        hint="Optional — mounting height, defaults per type"
      />
      <PositionFields
        idPrefix="lightFixture"
        x={initial?.x}
        z={initial?.z}
        hint="From the room's origin corner"
      />
      <div />
      <FormField
        label="Color"
        htmlFor="lightFixtureColor"
        hint="Optional"
        error={state.fieldErrors?.color?.[0]}
      >
        <ColorSwatchPicker
          name="color"
          id="lightFixtureColor"
          defaultValue={initial?.color ?? undefined}
        />
      </FormField>
      <NumberField
        label="Intensity"
        id="lightFixtureIntensity"
        name="intensity"
        defaultValue={initial?.intensity}
        hint="Optional"
      />
      <NotesField id="lightFixtureNotes" defaultValue={initial?.notes} fullWidth={false} />
      <RecordFormFooter
        editing={editing}
        addLabel="Add light fixture"
        isPending={isPending}
        error={state.error}
      />
    </RecordForm>
  );
}
