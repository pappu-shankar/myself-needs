"use client";

import { NativeSelect } from "@/components/ui/native-select";
import { FormField } from "@/components/ui/form-field";
import { FloorDialog, FixtureDialog, RoomDialog, StairDialog } from "./house-dialogs";
import { RecordSection, SectionTitle } from "./record-section";
import type { FloorFormValues } from "./floor-form";
import type { StairFormValues } from "./stair-form";
import type { RoomFormValues } from "./room-form";
import type { FixtureFormValues } from "./fixture-form";

const label = (value: string) => value.replace("_", " ");

export function FloorsSection({
  projectId,
  floors,
}: {
  projectId: number;
  floors: FloorFormValues[];
}) {
  return (
    <RecordSection
      heading={<SectionTitle>Floors</SectionTitle>}
      action={<FloorDialog projectId={projectId} triggerLabel="Add floor" />}
      emptyTitle="No floors yet"
      emptyDescription="Add a floor to start placing rooms."
      rows={floors}
      columns={[
        { header: "Name", value: (f) => f.name },
        { header: "Level", value: (f) => f.level, align: "right" },
        { header: "Wall height (m)", value: (f) => f.floorHeight, align: "right" },
      ]}
      rowAction={(f) => <FloorDialog projectId={projectId} floor={f} triggerLabel="Edit" />}
    />
  );
}

export function StairsSection({
  projectId,
  floors,
  stairs,
}: {
  projectId: number;
  floors: FloorFormValues[];
  stairs: StairFormValues[];
}) {
  const floorName = (id: number) => floors.find((f) => f.id === id)?.name ?? id;
  return (
    <RecordSection
      heading={<SectionTitle>Stairs</SectionTitle>}
      action={<StairDialog projectId={projectId} floors={floors} triggerLabel="Add stair flight" />}
      emptyTitle="No stairs yet"
      emptyDescription="Add a flight to connect two floors."
      rows={stairs}
      columns={[
        { header: "Name", value: (s) => s.name },
        {
          header: "From → To",
          value: (s) => `${floorName(s.fromFloorId)} → ${floorName(s.toFloorId)}`,
          muted: true,
        },
        { header: "Width × Run (m)", value: (s) => `${s.width} × ${s.run}`, align: "right" },
        { header: "Position (x, z)", value: (s) => `${s.x}, ${s.z}`, align: "right" },
      ]}
      rowAction={(s) => (
        <StairDialog projectId={projectId} floors={floors} stair={s} triggerLabel="Edit" />
      )}
    />
  );
}

/** A labelled select for choosing one record out of a list; the heading of a section. */
export function Picker({
  id,
  label: text,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: number | undefined;
  options: { id: number; name: string }[];
  onChange: (id: number) => void;
}) {
  return (
    <FormField label={text} htmlFor={id} className="min-w-48">
      <NativeSelect
        id={id}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
      >
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </NativeSelect>
    </FormField>
  );
}

export function RoomsSection({
  floorId,
  floors,
  floorValue,
  onFloorChange,
  rooms,
}: {
  floorId: number;
  floors: FloorFormValues[];
  floorValue: number | undefined;
  onFloorChange: (id: number) => void;
  rooms: RoomFormValues[];
}) {
  return (
    <RecordSection
      heading={
        <Picker
          id="floorPicker"
          label="Floor"
          value={floorValue}
          options={floors}
          onChange={onFloorChange}
        />
      }
      action={<RoomDialog floorId={floorId} triggerLabel="Add room" />}
      emptyTitle="No rooms on this floor yet"
      emptyDescription="Add a room to start placing it in the 3D view."
      rows={rooms}
      columns={[
        { header: "Name", value: (r) => r.name },
        { header: "Type", value: (r) => r.type, muted: true, capitalize: true },
        { header: "Width × Depth (m)", value: (r) => `${r.width} × ${r.depth}`, align: "right" },
        { header: "Position (x, z)", value: (r) => `${r.x}, ${r.z}`, align: "right" },
      ]}
      rowAction={(r) => <RoomDialog floorId={floorId} room={r} triggerLabel="Edit" />}
    />
  );
}

export function FixturesSection({
  floorId,
  fixtures,
}: {
  floorId: number;
  fixtures: FixtureFormValues[];
}) {
  return (
    <RecordSection
      heading={<SectionTitle>Fixtures</SectionTitle>}
      action={<FixtureDialog floorId={floorId} triggerLabel="Add fixture" />}
      emptyTitle="No fixtures yet"
      emptyDescription="Water inlets, sumps, septic tanks, and other utility points on this floor."
      rows={fixtures}
      columns={[
        { header: "Name", value: (fx) => fx.name },
        { header: "Category", value: (fx) => label(fx.category), muted: true, capitalize: true },
        { header: "Position (x, z)", value: (fx) => `${fx.x}, ${fx.z}`, align: "right" },
      ]}
      rowAction={(fx) => <FixtureDialog floorId={floorId} fixture={fx} triggerLabel="Edit" />}
    />
  );
}
