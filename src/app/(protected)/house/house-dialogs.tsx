"use client";

import { EntityDialog } from "./entity-dialog";
import { ProjectForm, type ProjectFormValues } from "./project-form";
import { FloorForm, type FloorFormValues } from "./floor-form";
import { RoomForm, type RoomFormValues } from "./room-form";
import { OpeningForm, type OpeningFormValues } from "./opening-form";
import { StairForm, type StairFormValues } from "./stair-form";
import { FixtureForm, type FixtureFormValues } from "./fixture-form";
import { WallStyleForm, type WallStyleFormValues } from "./wall-style-form";
import { FurnitureForm, type FurnitureFormValues } from "./furniture-form";
import { LightFixtureForm, type LightFixtureFormValues } from "./light-fixture-form";

/**
 * One thin wrapper per record type: its title, its description and its form,
 * on top of `EntityDialog`. `open` / `onOpenChange` (and no `triggerLabel`)
 * let a click in the 3D view or on the plan drive the dialog.
 */
type Control = { triggerLabel?: string; open?: boolean; onOpenChange?: (open: boolean) => void };

export function ProjectDialog({
  project,
  triggerLabel,
}: {
  project?: ProjectFormValues;
  triggerLabel: string;
}) {
  return (
    <EntityDialog
      noun="project"
      description="A house or renovation design — rooms and floors live inside it."
      editing={!!project}
      triggerLabel={triggerLabel}
    >
      {(close) => <ProjectForm project={project} onSuccess={close} />}
    </EntityDialog>
  );
}

export function FloorDialog({
  projectId,
  floor,
  triggerLabel,
}: {
  projectId: number;
  floor?: FloorFormValues;
  triggerLabel: string;
}) {
  return (
    <EntityDialog
      noun="floor"
      description="Floors stack vertically by level — rooms live inside a floor."
      editing={!!floor}
      triggerLabel={triggerLabel}
    >
      {(close) => <FloorForm projectId={projectId} floor={floor} onSuccess={close} />}
    </EntityDialog>
  );
}

export function StairDialog({
  projectId,
  floors,
  stair,
  triggerLabel,
}: {
  projectId: number;
  floors: FloorFormValues[];
  stair?: StairFormValues;
  triggerLabel: string;
}) {
  return (
    <EntityDialog
      noun="stair flight"
      description="One straight flight connecting two floors. A switchback stair is entered as two or more adjacent flights."
      editing={!!stair}
      triggerLabel={triggerLabel}
    >
      {(close) => (
        <StairForm projectId={projectId} floors={floors} stair={stair} onSuccess={close} />
      )}
    </EntityDialog>
  );
}

export function FixtureDialog({
  floorId,
  fixture,
  triggerLabel,
}: {
  floorId: number;
  fixture?: FixtureFormValues;
  triggerLabel: string;
}) {
  return (
    <EntityDialog
      noun="fixture"
      description="A point-like utility element on the floor's plan — not tied to any one room."
      editing={!!fixture}
      triggerLabel={triggerLabel}
    >
      {(close) => <FixtureForm floorId={floorId} fixture={fixture} onSuccess={close} />}
    </EntityDialog>
  );
}

export function WallStyleDialog({
  roomId,
  wallStyle,
  triggerLabel,
}: {
  roomId: number;
  wallStyle?: WallStyleFormValues;
  triggerLabel: string;
}) {
  return (
    <EntityDialog
      noun="wall style"
      description="Override one of the room's 4 walls to be open or a railing instead of solid — for balcony edges and open-concept landings."
      editing={!!wallStyle}
      triggerLabel={triggerLabel}
    >
      {(close) => <WallStyleForm roomId={roomId} wallStyle={wallStyle} onSuccess={close} />}
    </EntityDialog>
  );
}

export function RoomDialog({
  floorId,
  room,
  ...control
}: { floorId: number; room?: RoomFormValues } & Control) {
  return (
    <EntityDialog
      noun="room"
      description="Position and dimensions are in meters, relative to the floor's origin corner."
      editing={!!room}
      {...control}
    >
      {(close) => <RoomForm floorId={floorId} room={room} onSuccess={close} />}
    </EntityDialog>
  );
}

export function OpeningDialog({
  roomId,
  opening,
  ...control
}: { roomId: number; opening?: OpeningFormValues } & Control) {
  return (
    <EntityDialog
      noun="opening"
      description="A door or window on one of the room's 4 walls, offset from that wall's start corner."
      editing={!!opening}
      {...control}
    >
      {(close) => <OpeningForm roomId={roomId} opening={opening} onSuccess={close} />}
    </EntityDialog>
  );
}

export function FurnitureDialog({
  roomId,
  furniture,
  ...control
}: { roomId: number; furniture?: FurnitureFormValues } & Control) {
  return (
    <EntityDialog
      noun="furniture"
      description="A simple placeable item in the room, rendered as a colored box — not a 3D model."
      editing={!!furniture}
      {...control}
    >
      {(close) => <FurnitureForm roomId={roomId} furniture={furniture} onSuccess={close} />}
    </EntityDialog>
  );
}

export function LightFixtureDialog({
  roomId,
  lightFixture,
  ...control
}: { roomId: number; lightFixture?: LightFixtureFormValues } & Control) {
  return (
    <EntityDialog
      noun="light fixture"
      description="An actual light source in the room — rendered as a fixture marker and a real light that illuminates the scene."
      editing={!!lightFixture}
      {...control}
    >
      {(close) => (
        <LightFixtureForm roomId={roomId} lightFixture={lightFixture} onSuccess={close} />
      )}
    </EntityDialog>
  );
}
