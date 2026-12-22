"use client";

import { useState } from "react";
import {
  RecordForm,
  RecordFormFooter,
  NumberField,
  NotesField,
  useRecordForm,
} from "./_components/record-form";
import { addOpeningAction, updateOpeningAction } from "@/modules/house/actions/openings";
import {
  WALL_SIDES,
  OPENING_TYPES,
  DOOR_STYLES,
  WINDOW_STYLES,
  type WallSide,
  type OpeningType,
  type DoorStyle,
  type WindowStyle,
} from "@/modules/house/contracts";
import { FormField } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/native-select";

const WALL_LABELS: Record<WallSide, string> = {
  north: "North",
  south: "South",
  east: "East",
  west: "West",
};

const TYPE_LABELS: Record<OpeningType, string> = {
  door: "Door",
  window: "Window",
};

const DOOR_STYLE_LABELS: Record<DoorStyle, string> = {
  hinged: "Hinged",
  sliding: "Sliding",
  french: "French",
  flush: "Flush",
  louvered: "Louvered",
};

const WINDOW_STYLE_LABELS: Record<WindowStyle, string> = {
  fixed: "Fixed",
  casement: "Casement",
  sliding: "Sliding",
  awning: "Awning",
  louvered: "Louvered",
};

export interface OpeningFormValues {
  id: number;
  wall: WallSide;
  type: OpeningType;
  /** Loosely typed to match the DB column (no enum constraint there — valid values depend on `type`, see openings.ts schema). */
  style: string | null;
  offset: number;
  width: number;
  height: number | null;
  sillHeight: number | null;
  notes: string | null;
}

export function OpeningForm({
  roomId,
  opening,
  onSuccess,
}: {
  roomId: number;
  opening?: OpeningFormValues;
  onSuccess?: () => void;
}) {
  const { initial, state, formAction, isPending, editing } = useRecordForm(
    opening,
    { add: addOpeningAction, update: updateOpeningAction },
    onSuccess,
  );
  const [type, setType] = useState<OpeningType>(initial?.type ?? "door");
  const styleOptions = type === "door" ? DOOR_STYLES : WINDOW_STYLES;
  const styleLabels: Record<string, string> =
    type === "door" ? DOOR_STYLE_LABELS : WINDOW_STYLE_LABELS;

  return (
    <RecordForm action={formAction} id={initial?.id} parent={{ name: "roomId", value: roomId }}>
      <FormField label="Wall" htmlFor="openingWall">
        <NativeSelect name="wall" id="openingWall" defaultValue={initial?.wall ?? "north"}>
          {WALL_SIDES.map((w) => (
            <option key={w} value={w}>
              {WALL_LABELS[w]}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label="Type" htmlFor="openingType">
        <NativeSelect
          name="type"
          id="openingType"
          value={type}
          onChange={(e) => setType(e.target.value as OpeningType)}
        >
          {OPENING_TYPES.map((t) => (
            <option key={t} value={t}>
              {TYPE_LABELS[t]}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label="Style" htmlFor="openingStyle" hint="Optional">
        <NativeSelect
          name="style"
          id="openingStyle"
          defaultValue={
            initial?.style && (styleOptions as readonly string[]).includes(initial.style)
              ? initial.style
              : ""
          }
        >
          <option value="">—</option>
          {styleOptions.map((s) => (
            <option key={s} value={s}>
              {styleLabels[s]}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <NumberField
        label="Offset (m)"
        id="openingOffset"
        name="offset"
        defaultValue={initial?.offset ?? 0}
        hint="From the wall's start corner"
      />
      <NumberField
        label="Width (m)"
        id="openingWidth"
        name="width"
        defaultValue={initial?.width}
        required
      />
      <NumberField
        label="Height (m)"
        id="openingHeight"
        name="height"
        defaultValue={initial?.height}
        hint="Optional"
      />
      <NumberField
        label="Sill height (m)"
        id="openingSillHeight"
        name="sillHeight"
        defaultValue={initial?.sillHeight}
        hint="Optional — windows only"
      />
      <NotesField id="openingNotes" defaultValue={initial?.notes} />
      <RecordFormFooter
        editing={editing}
        addLabel="Add opening"
        isPending={isPending}
        error={state.error}
      />
    </RecordForm>
  );
}
