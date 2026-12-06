"use client";

import { useMemo, useState } from "react";
import type { HouseModel } from "@/modules/house";
import {
  ProjectDialog,
  RoomDialog,
  OpeningDialog,
  FurnitureDialog,
  LightFixtureDialog,
} from "./house-dialogs";
import type { HouseSelection } from "./selection";
import { PlanSection, ViewerSection } from "./canvas-sections";
import {
  Picker,
  FloorsSection,
  StairsSection,
  RoomsSection,
  FixturesSection,
} from "./structure-sections";
import {
  OpeningsSection,
  WallStylesSection,
  FurnitureSection,
  LightFixturesSection,
} from "./room-sections";
import type { ProjectFormValues } from "./project-form";
import type { FloorFormValues } from "./floor-form";
import type { RoomFormValues } from "./room-form";
import type { OpeningFormValues } from "./opening-form";
import type { StairFormValues } from "./stair-form";
import type { FixtureFormValues } from "./fixture-form";
import type { WallStyleFormValues } from "./wall-style-form";
import type { FurnitureFormValues } from "./furniture-form";
import type { LightFixtureFormValues } from "./light-fixture-form";

/** First map entry whose list contains a row with this `id` — used to resolve a 3D-view click (an entity id) back to both its row and its parent key (a floor/room id), since the click only reports the id. */
function findInMap<T extends { id: number }>(
  map: Record<number, T[]>,
  id: number,
): { key: number; item: T } | undefined {
  for (const [key, items] of Object.entries(map)) {
    const item = items.find((i) => i.id === id);
    if (item) return { key: Number(key), item };
  }
  return undefined;
}

export function HouseWorkspace({
  projects,
  floorsByProject,
  roomsByFloor,
  openingsByRoom,
  fixturesByFloor,
  stairsByProject,
  wallStylesByRoom,
  furnitureByRoom,
  lightFixturesByRoom,
  modelByProject,
}: {
  projects: ProjectFormValues[];
  floorsByProject: Record<number, FloorFormValues[]>;
  roomsByFloor: Record<number, RoomFormValues[]>;
  openingsByRoom: Record<number, OpeningFormValues[]>;
  fixturesByFloor: Record<number, FixtureFormValues[]>;
  stairsByProject: Record<number, StairFormValues[]>;
  wallStylesByRoom: Record<number, WallStyleFormValues[]>;
  furnitureByRoom: Record<number, FurnitureFormValues[]>;
  lightFixturesByRoom: Record<number, LightFixtureFormValues[]>;
  modelByProject: Record<number, HouseModel | null>;
}) {
  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id);
  const project = projects.find((p) => p.id === selectedProjectId);
  const floors = useMemo(
    () => (project ? (floorsByProject[project.id] ?? []) : []),
    [project, floorsByProject],
  );
  const stairs = useMemo(
    () => (project ? (stairsByProject[project.id] ?? []) : []),
    [project, stairsByProject],
  );

  const [selectedFloorId, setSelectedFloorId] = useState(floors[0]?.id);
  const floor = floors.find((f) => f.id === selectedFloorId) ?? floors[0];
  const rooms = useMemo(() => (floor ? (roomsByFloor[floor.id] ?? []) : []), [floor, roomsByFloor]);
  const fixtures = useMemo(
    () => (floor ? (fixturesByFloor[floor.id] ?? []) : []),
    [floor, fixturesByFloor],
  );

  const [selectedRoomId, setSelectedRoomId] = useState(rooms[0]?.id);
  const room = rooms.find((r) => r.id === selectedRoomId) ?? rooms[0];
  const openings = useMemo(
    () => (room ? (openingsByRoom[room.id] ?? []) : []),
    [room, openingsByRoom],
  );
  const wallStyles = useMemo(
    () => (room ? (wallStylesByRoom[room.id] ?? []) : []),
    [room, wallStylesByRoom],
  );
  const furniture = useMemo(
    () => (room ? (furnitureByRoom[room.id] ?? []) : []),
    [room, furnitureByRoom],
  );
  const lightFixtures = useMemo(
    () => (room ? (lightFixturesByRoom[room.id] ?? []) : []),
    [room, lightFixturesByRoom],
  );

  const [selection, setSelection] = useState<HouseSelection | null>(null);
  const selectedRoom =
    selection?.kind === "room" ? findInMap(roomsByFloor, selection.id) : undefined;
  const selectedOpening =
    selection?.kind === "opening" ? findInMap(openingsByRoom, selection.id) : undefined;
  const selectedFurniture =
    selection?.kind === "furniture" ? findInMap(furnitureByRoom, selection.id) : undefined;
  const selectedLightFixture =
    selection?.kind === "lightFixture" ? findInMap(lightFixturesByRoom, selection.id) : undefined;

  if (!project) return null;
  const model = modelByProject[project.id];

  function handleProjectChange(id: number) {
    setSelectedProjectId(id);
    const nextFloors = floorsByProject[id] ?? [];
    setSelectedFloorId(nextFloors[0]?.id);
    setSelectedRoomId((roomsByFloor[nextFloors[0]?.id ?? -1] ?? [])[0]?.id);
  }

  function handleFloorChange(id: number) {
    setSelectedFloorId(id);
    setSelectedRoomId((roomsByFloor[id] ?? [])[0]?.id);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Picker
          id="projectPicker"
          label="Project"
          value={project.id}
          options={projects}
          onChange={handleProjectChange}
        />
        <div className="flex gap-2">
          <ProjectDialog project={project} triggerLabel="Edit project" />
          <ProjectDialog triggerLabel="Add project" />
        </div>
      </div>

      <FloorsSection projectId={project.id} floors={floors} />

      {floors.length >= 2 && (
        <StairsSection projectId={project.id} floors={floors} stairs={stairs} />
      )}

      {floor && (
        <RoomsSection
          floorId={floor.id}
          floors={floors}
          floorValue={floor.id}
          onFloorChange={handleFloorChange}
          rooms={rooms}
        />
      )}

      {floor && <FixturesSection floorId={floor.id} fixtures={fixtures} />}

      {rooms.length > 0 && room && (
        <OpeningsSection
          roomId={room.id}
          rooms={rooms}
          roomValue={room.id}
          onRoomChange={setSelectedRoomId}
          openings={openings}
        />
      )}

      {room && <WallStylesSection roomId={room.id} wallStyles={wallStyles} />}
      {room && <FurnitureSection roomId={room.id} furniture={furniture} />}
      {room && <LightFixturesSection roomId={room.id} lightFixtures={lightFixtures} />}

      {selectedRoom && (
        <RoomDialog
          key={`room-${selectedRoom.item.id}`}
          floorId={selectedRoom.key}
          room={selectedRoom.item}
          open
          onOpenChange={(o) => !o && setSelection(null)}
        />
      )}
      {selectedOpening && (
        <OpeningDialog
          key={`opening-${selectedOpening.item.id}`}
          roomId={selectedOpening.key}
          opening={selectedOpening.item}
          open
          onOpenChange={(o) => !o && setSelection(null)}
        />
      )}
      {selectedFurniture && (
        <FurnitureDialog
          key={`furniture-${selectedFurniture.item.id}`}
          roomId={selectedFurniture.key}
          furniture={selectedFurniture.item}
          open
          onOpenChange={(o) => !o && setSelection(null)}
        />
      )}
      {selectedLightFixture && (
        <LightFixtureDialog
          key={`lightFixture-${selectedLightFixture.item.id}`}
          roomId={selectedLightFixture.key}
          lightFixture={selectedLightFixture.item}
          open
          onOpenChange={(o) => !o && setSelection(null)}
        />
      )}

      {floor && (
        <PlanSection
          floorId={floor.id}
          floorName={floor.name}
          rooms={rooms}
          openingsByRoom={openingsByRoom}
          furnitureByRoom={furnitureByRoom}
          onSelect={setSelection}
        />
      )}

      <ViewerSection model={model} onSelect={setSelection} />
    </div>
  );
}
