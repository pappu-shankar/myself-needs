"use client";

import {
  FurnitureDialog,
  LightFixtureDialog,
  OpeningDialog,
  WallStyleDialog,
} from "./house-dialogs";
import { RecordSection, SectionTitle } from "./record-section";
import { Picker } from "./structure-sections";
import type { RoomFormValues } from "./room-form";
import type { OpeningFormValues } from "./opening-form";
import type { WallStyleFormValues } from "./wall-style-form";
import type { FurnitureFormValues } from "./furniture-form";
import type { LightFixtureFormValues } from "./light-fixture-form";

const label = (value: string) => value.replace("_", " ");

export function OpeningsSection({
  roomId,
  rooms,
  roomValue,
  onRoomChange,
  openings,
}: {
  roomId: number;
  rooms: RoomFormValues[];
  roomValue: number | undefined;
  onRoomChange: (id: number) => void;
  openings: OpeningFormValues[];
}) {
  return (
    <RecordSection
      heading={
        <Picker
          id="roomPicker"
          label="Room"
          value={roomValue}
          options={rooms}
          onChange={onRoomChange}
        />
      }
      action={<OpeningDialog roomId={roomId} triggerLabel="Add opening" />}
      emptyTitle="No doors or windows on this room yet"
      emptyDescription="Add an opening to place a door or window on one of its walls."
      rows={openings}
      columns={[
        { header: "Wall", value: (o) => o.wall, capitalize: true },
        { header: "Type", value: (o) => o.type, muted: true, capitalize: true },
        { header: "Offset (m)", value: (o) => o.offset, align: "right" },
        { header: "Width (m)", value: (o) => o.width, align: "right" },
      ]}
      rowAction={(o) => <OpeningDialog roomId={roomId} opening={o} triggerLabel="Edit" />}
    />
  );
}

export function WallStylesSection({
  roomId,
  wallStyles,
}: {
  roomId: number;
  wallStyles: WallStyleFormValues[];
}) {
  return (
    <RecordSection
      heading={<SectionTitle>Wall styles</SectionTitle>}
      action={<WallStyleDialog roomId={roomId} triggerLabel="Add wall style" />}
      emptyTitle="All 4 walls are solid"
      emptyDescription="Override a wall to open or railing — for a balcony edge or an open-concept landing."
      rows={wallStyles}
      columns={[
        { header: "Wall", value: (w) => w.wall, capitalize: true },
        { header: "Style", value: (w) => w.style, muted: true, capitalize: true },
        { header: "Railing height (m)", value: (w) => w.railingHeight ?? "—", align: "right" },
        { header: "Color", value: (w) => w.color ?? "—", muted: true },
      ]}
      rowAction={(w) => <WallStyleDialog roomId={roomId} wallStyle={w} triggerLabel="Edit" />}
    />
  );
}

export function FurnitureSection({
  roomId,
  furniture,
}: {
  roomId: number;
  furniture: FurnitureFormValues[];
}) {
  return (
    <RecordSection
      heading={<SectionTitle>Furniture</SectionTitle>}
      action={<FurnitureDialog roomId={roomId} triggerLabel="Add furniture" />}
      emptyTitle="No furniture yet"
      emptyDescription="Beds, sofas, tables — placed as simple colored boxes, not 3D models."
      rows={furniture}
      columns={[
        { header: "Name", value: (fu) => fu.name },
        { header: "Category", value: (fu) => label(fu.category), muted: true, capitalize: true },
        {
          header: "Width × Depth × Height (m)",
          value: (fu) => `${fu.width} × ${fu.depth} × ${fu.height}`,
          align: "right",
        },
        { header: "Position (x, z)", value: (fu) => `${fu.x}, ${fu.z}`, align: "right" },
      ]}
      rowAction={(fu) => <FurnitureDialog roomId={roomId} furniture={fu} triggerLabel="Edit" />}
    />
  );
}

export function LightFixturesSection({
  roomId,
  lightFixtures,
}: {
  roomId: number;
  lightFixtures: LightFixtureFormValues[];
}) {
  return (
    <RecordSection
      heading={<SectionTitle>Light fixtures</SectionTitle>}
      action={<LightFixtureDialog roomId={roomId} triggerLabel="Add light fixture" />}
      emptyTitle="No light fixtures yet"
      emptyDescription="Ceiling, wall, pendant, or floor lamps — rendered as real lights, not just markers."
      rows={lightFixtures}
      columns={[
        { header: "Name", value: (lf) => lf.name },
        { header: "Type", value: (lf) => label(lf.type), muted: true, capitalize: true },
        { header: "Position (x, z)", value: (lf) => `${lf.x}, ${lf.z}`, align: "right" },
        { header: "Color", value: (lf) => lf.color ?? "—", muted: true },
      ]}
      rowAction={(lf) => (
        <LightFixtureDialog roomId={roomId} lightFixture={lf} triggerLabel="Edit" />
      )}
    />
  );
}
