"use client";

import { useState } from "react";
import {
  RecordForm,
  RecordFormFooter,
  NumberField,
  NotesField,
  useRecordForm,
} from "./_components/record-form";
import { addWallStyleAction, updateWallStyleAction } from "@/modules/house/actions/wall-styles";
import {
  WALL_SIDES,
  WALL_STYLES,
  type WallSide,
  type WallStyleValue,
} from "@/modules/house/contracts";
import { FormField } from "@/components/ui/form-field";
import { ColorSwatchPicker } from "@/components/ui/color-swatch-picker";
import { NativeSelect } from "@/components/ui/native-select";

const WALL_LABELS: Record<WallSide, string> = {
  north: "North",
  south: "South",
  east: "East",
  west: "West",
};

const STYLE_LABELS: Record<WallStyleValue, string> = {
  open: "Open (no wall)",
  railing: "Railing",
  painted: "Painted (solid, different color)",
};

export interface WallStyleFormValues {
  id: number;
  wall: WallSide;
  style: WallStyleValue;
  railingHeight: number | null;
  color: string | null;
  notes: string | null;
}

export function WallStyleForm({
  roomId,
  wallStyle,
  onSuccess,
}: {
  roomId: number;
  wallStyle?: WallStyleFormValues;
  onSuccess?: () => void;
}) {
  const { initial, state, formAction, isPending, editing } = useRecordForm(
    wallStyle,
    { add: addWallStyleAction, update: updateWallStyleAction },
    onSuccess,
  );
  const [style, setStyle] = useState<WallStyleValue>(initial?.style ?? "railing");

  return (
    <RecordForm action={formAction} id={initial?.id} parent={{ name: "roomId", value: roomId }}>
      <FormField label="Wall" htmlFor="wallStyleWall">
        <NativeSelect name="wall" id="wallStyleWall" defaultValue={initial?.wall ?? "north"}>
          {WALL_SIDES.map((w) => (
            <option key={w} value={w}>
              {WALL_LABELS[w]}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField
        label="Style"
        htmlFor="wallStyleStyle"
        hint="The default (no override) is a solid wall"
      >
        <NativeSelect
          name="style"
          id="wallStyleStyle"
          value={style}
          onChange={(e) => setStyle(e.target.value as WallStyleValue)}
        >
          {WALL_STYLES.map((s) => (
            <option key={s} value={s}>
              {STYLE_LABELS[s]}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      {style === "railing" && (
        <NumberField
          label="Railing height (m)"
          id="wallStyleRailingHeight"
          name="railingHeight"
          defaultValue={initial?.railingHeight}
          hint="Optional — default ~1m"
        />
      )}
      {style === "painted" && (
        <FormField label="Color" htmlFor="wallStyleColor" error={state.fieldErrors?.color?.[0]}>
          <ColorSwatchPicker
            name="color"
            id="wallStyleColor"
            defaultValue={initial?.color ?? undefined}
          />
        </FormField>
      )}
      <NotesField id="wallStyleNotes" defaultValue={initial?.notes} />
      <RecordFormFooter
        editing={editing}
        addLabel="Add wall style"
        isPending={isPending}
        error={state.error}
      />
    </RecordForm>
  );
}
