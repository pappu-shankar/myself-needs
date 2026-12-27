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
import { addRoomAction, updateRoomAction } from "@/modules/house/actions/rooms";
import { ROOM_TYPES, type RoomType, type MaterialFinish } from "@/modules/house/contracts";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { ColorSwatchPicker } from "@/components/ui/color-swatch-picker";
import { NativeSelect } from "@/components/ui/native-select";

const TYPE_LABELS: Record<RoomType, string> = {
  bedroom: "Bedroom",
  bathroom: "Bathroom",
  kitchen: "Kitchen",
  living: "Living room",
  dining: "Dining room",
  hallway: "Hallway",
  garage: "Garage",
  balcony: "Balcony",
  other: "Other",
};

export interface RoomFormValues {
  id: number;
  name: string;
  type: RoomType;
  x: number;
  z: number;
  width: number;
  depth: number;
  wallHeight: number | null;
  color: string | null;
  material: MaterialFinish | null;
  notes: string | null;
}

export function RoomForm({
  floorId,
  room,
  onSuccess,
}: {
  floorId: number;
  room?: RoomFormValues;
  onSuccess?: () => void;
}) {
  const { initial, state, formAction, isPending, editing } = useRecordForm(
    room,
    { add: addRoomAction, update: updateRoomAction },
    onSuccess,
  );

  return (
    <RecordForm action={formAction} id={initial?.id} parent={{ name: "floorId", value: floorId }}>
      <FormField label="Name" htmlFor="roomName">
        <Input type="text" name="name" id="roomName" defaultValue={initial?.name} required />
      </FormField>
      <FormField label="Type" htmlFor="roomType">
        <NativeSelect name="type" id="roomType" defaultValue={initial?.type ?? "bedroom"}>
          {ROOM_TYPES.map((t) => (
            <option key={t} value={t}>
              {TYPE_LABELS[t]}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <NumberField
        label="Width (m)"
        id="roomWidth"
        name="width"
        defaultValue={initial?.width}
        required
      />
      <NumberField
        label="Depth (m)"
        id="roomDepth"
        name="depth"
        defaultValue={initial?.depth}
        required
      />
      <PositionFields
        idPrefix="room"
        x={initial?.x}
        z={initial?.z}
        hint="From the floor's origin corner"
      />
      <NumberField
        label="Wall height (m)"
        id="roomWallHeight"
        name="wallHeight"
        defaultValue={initial?.wallHeight}
        hint="Optional — overrides the floor's default"
      />
      <FormField
        label="Color"
        htmlFor="roomColor"
        hint="Optional"
        error={state.fieldErrors?.color?.[0]}
      >
        <ColorSwatchPicker name="color" id="roomColor" defaultValue={initial?.color ?? undefined} />
      </FormField>
      <MaterialField
        id="roomMaterial"
        defaultValue={initial?.material}
        hint="Optional — how the walls read under light"
      />
      <NotesField id="roomNotes" defaultValue={initial?.notes} />
      <RecordFormFooter
        editing={editing}
        addLabel="Add room"
        isPending={isPending}
        error={state.error}
      />
    </RecordForm>
  );
}
