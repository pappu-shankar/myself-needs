"use client";

import {
  RecordForm,
  RecordFormFooter,
  PositionFields,
  NotesField,
  useRecordForm,
} from "./_components/record-form";
import { addFixtureAction, updateFixtureAction } from "@/modules/house/actions/fixtures";
import { FIXTURE_CATEGORIES, type FixtureCategory } from "@/modules/house/contracts";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/native-select";

const CATEGORY_LABELS: Record<FixtureCategory, string> = {
  water_inlet: "Water inlet",
  sump: "Sump",
  septic_tank: "Septic tank",
  overhead_tank: "Overhead tank",
  drain_outlet: "Drain outlet",
  electrical_panel: "Electrical panel",
  other: "Other",
};

export interface FixtureFormValues {
  id: number;
  name: string;
  category: FixtureCategory;
  x: number;
  z: number;
  notes: string | null;
}

export function FixtureForm({
  floorId,
  fixture,
  onSuccess,
}: {
  floorId: number;
  fixture?: FixtureFormValues;
  onSuccess?: () => void;
}) {
  const { initial, state, formAction, isPending, editing } = useRecordForm(
    fixture,
    { add: addFixtureAction, update: updateFixtureAction },
    onSuccess,
  );

  return (
    <RecordForm action={formAction} id={initial?.id} parent={{ name: "floorId", value: floorId }}>
      <FormField label="Name" htmlFor="fixtureName">
        <Input type="text" name="name" id="fixtureName" defaultValue={initial?.name} required />
      </FormField>
      <FormField label="Category" htmlFor="fixtureCategory">
        <NativeSelect
          name="category"
          id="fixtureCategory"
          defaultValue={initial?.category ?? "water_inlet"}
        >
          {FIXTURE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <div />
      <PositionFields
        idPrefix="fixture"
        x={initial?.x}
        z={initial?.z}
        hint="From the floor's origin corner"
      />
      <div />
      <NotesField id="fixtureNotes" defaultValue={initial?.notes} />
      <RecordFormFooter
        editing={editing}
        addLabel="Add fixture"
        isPending={isPending}
        error={state.error}
      />
    </RecordForm>
  );
}
