"use client";

import {
  RecordForm,
  RecordFormFooter,
  NumberField,
  PositionFields,
  NotesField,
  MaterialField,
  useRecordForm,
} from "./_components/record-form";
import { addFurnitureAction, updateFurnitureAction } from "@/modules/house/actions/furniture";
import {
  FURNITURE_CATEGORIES,
  type FurnitureCategory,
  type MaterialFinish,
} from "@/modules/house/contracts";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { ColorSwatchPicker } from "@/components/ui/color-swatch-picker";
import { NativeSelect } from "@/components/ui/native-select";

const CATEGORY_LABELS: Record<FurnitureCategory, string> = {
  bed: "Bed",
  sofa: "Sofa",
  table: "Table",
  chair: "Chair",
  wardrobe: "Wardrobe",
  desk: "Desk",
  tv_unit: "TV unit",
  other: "Other",
};

export interface FurnitureFormValues {
  id: number;
  name: string;
  category: FurnitureCategory;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  rotationDegrees: number;
  color: string | null;
  material: MaterialFinish | null;
  notes: string | null;
}

export function FurnitureForm({
  roomId,
  furniture,
  onSuccess,
}: {
  roomId: number;
  furniture?: FurnitureFormValues;
  onSuccess?: () => void;
}) {
  const { initial, state, formAction, isPending, editing } = useRecordForm(
    furniture,
    { add: addFurnitureAction, update: updateFurnitureAction },
    onSuccess,
  );

  return (
    <RecordForm action={formAction} id={initial?.id} parent={{ name: "roomId", value: roomId }}>
      <FormField label="Name" htmlFor="furnitureName">
        <Input type="text" name="name" id="furnitureName" defaultValue={initial?.name} required />
      </FormField>
      <FormField label="Category" htmlFor="furnitureCategory">
        <NativeSelect
          name="category"
          id="furnitureCategory"
          defaultValue={initial?.category ?? "bed"}
        >
          {FURNITURE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <NumberField
        label="Rotation (degrees)"
        id="furnitureRotation"
        name="rotationDegrees"
        defaultValue={initial?.rotationDegrees ?? 0}
        hint="0 = width along +x"
      />
      <PositionFields
        idPrefix="furniture"
        x={initial?.x}
        z={initial?.z}
        hint="From the room's origin corner"
      />
      <div />
      <NumberField
        label="Width (m)"
        id="furnitureWidth"
        name="width"
        defaultValue={initial?.width}
        required
      />
      <NumberField
        label="Depth (m)"
        id="furnitureDepth"
        name="depth"
        defaultValue={initial?.depth}
        required
      />
      <NumberField
        label="Height (m)"
        id="furnitureHeight"
        name="height"
        defaultValue={initial?.height}
        required
      />
      <FormField
        label="Color"
        htmlFor="furnitureColor"
        hint="Optional"
        error={state.fieldErrors?.color?.[0]}
      >
        <ColorSwatchPicker
          name="color"
          id="furnitureColor"
          defaultValue={initial?.color ?? undefined}
        />
      </FormField>
      <MaterialField id="furnitureMaterial" defaultValue={initial?.material} />
      <NotesField id="furnitureNotes" defaultValue={initial?.notes} />
      <RecordFormFooter
        editing={editing}
        addLabel="Add furniture"
        isPending={isPending}
        error={state.error}
      />
    </RecordForm>
  );
}
