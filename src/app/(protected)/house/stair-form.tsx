"use client";

import {
  RecordForm,
  RecordFormFooter,
  NumberField,
  PositionFields,
  NotesField,
  useRecordForm,
} from "./_components/record-form";
import { addStairAction, updateStairAction } from "@/modules/house/actions/stairs";
import { STAIR_RAILING_SIDES, type StairRailingSide } from "@/modules/house/contracts";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import type { FloorFormValues } from "./floor-form";
import { NativeSelect } from "@/components/ui/native-select";

const RAILING_SIDE_LABELS: Record<StairRailingSide, string> = {
  none: "None",
  left: "Left only",
  right: "Right only",
  both: "Both sides",
};

export interface StairFormValues {
  id: number;
  fromFloorId: number;
  toFloorId: number;
  name: string;
  x: number;
  z: number;
  width: number;
  run: number;
  rotationDegrees: number;
  railingSide: StairRailingSide;
  railingHeight: number | null;
  notes: string | null;
}

export function StairForm({
  projectId,
  floors,
  stair,
  onSuccess,
}: {
  projectId: number;
  floors: FloorFormValues[];
  stair?: StairFormValues;
  onSuccess?: () => void;
}) {
  const { initial, state, formAction, isPending, editing } = useRecordForm(
    stair,
    { add: addStairAction, update: updateStairAction },
    onSuccess,
  );

  return (
    <RecordForm
      action={formAction}
      id={initial?.id}
      parent={{ name: "projectId", value: projectId }}
    >
      <FormField label="Name" htmlFor="stairName" className="sm:col-span-2">
        <Input
          type="text"
          name="name"
          id="stairName"
          defaultValue={initial?.name}
          placeholder="e.g. Ground to first flight"
          required
        />
      </FormField>
      <FormField label="From floor" htmlFor="stairFromFloor">
        <NativeSelect
          name="fromFloorId"
          id="stairFromFloor"
          defaultValue={initial?.fromFloorId ?? floors[0]?.id}
        >
          {floors.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label="To floor" htmlFor="stairToFloor">
        <NativeSelect
          name="toFloorId"
          id="stairToFloor"
          defaultValue={initial?.toFloorId ?? floors[1]?.id ?? floors[0]?.id}
        >
          {floors.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <NumberField
        label="Rotation (degrees)"
        id="stairRotation"
        name="rotationDegrees"
        defaultValue={initial?.rotationDegrees ?? 0}
        hint="0 = runs along +x"
      />
      <PositionFields
        idPrefix="stair"
        x={initial?.x}
        z={initial?.z}
        hint="Flight's starting corner"
      />
      <NumberField
        label="Width (m)"
        id="stairWidth"
        name="width"
        defaultValue={initial?.width}
        required
      />
      <NumberField
        label="Run (m)"
        id="stairRun"
        name="run"
        defaultValue={initial?.run}
        hint="Horizontal length of this flight"
        required
      />
      <FormField label="Railing" htmlFor="stairRailingSide">
        <NativeSelect
          name="railingSide"
          id="stairRailingSide"
          defaultValue={initial?.railingSide ?? "both"}
        >
          {STAIR_RAILING_SIDES.map((s) => (
            <option key={s} value={s}>
              {RAILING_SIDE_LABELS[s]}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <NumberField
        label="Railing height (m)"
        id="stairRailingHeight"
        name="railingHeight"
        defaultValue={initial?.railingHeight}
        hint="Optional — default ~0.9m"
      />
      <NotesField id="stairNotes" defaultValue={initial?.notes} />
      <RecordFormFooter
        editing={editing}
        addLabel="Add stair"
        isPending={isPending}
        error={state.error}
      />
    </RecordForm>
  );
}
