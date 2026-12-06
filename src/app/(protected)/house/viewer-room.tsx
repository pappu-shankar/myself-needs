"use client";

import type { RoomModel, OpeningModel, FurnitureModel, LightFixtureModel } from "@/modules/house";
import { WALL_SIDES } from "@/modules/house/contracts";
import type { HouseSelection } from "./selection";
import { selectableProps } from "./viewer-select";
import { Wall } from "./viewer-wall";
import {
  DEFAULT_DOOR_HEIGHT,
  DEFAULT_DOOR_SILL,
  DEFAULT_LIGHT_COLOR,
  DEFAULT_LIGHT_HEIGHT,
  DEFAULT_LIGHT_INTENSITY,
  DEFAULT_WINDOW_HEIGHT,
  DEFAULT_WINDOW_SILL,
  FURNITURE_CATEGORY_COLORS,
  FURNITURE_MATERIAL_PROPS,
  LIGHT_FIXTURE_MARKER_RADIUS,
  MATERIAL_PRESETS,
  OPENING_COLORS,
  OPENING_PANEL_THICKNESS,
  WALL_MATERIAL_PROPS,
} from "./viewer-constants";

export function RoomWalls({
  room,
  yOffset,
  onSelect,
}: {
  room: RoomModel;
  yOffset: number;
  onSelect?: (selection: HouseSelection) => void;
}) {
  return (
    <group>
      {WALL_SIDES.map((wall) => (
        <Wall key={wall} room={room} wall={wall} yOffset={yOffset} onSelect={onSelect} />
      ))}
      {room.openings.map((opening) => (
        <OpeningPanel
          key={opening.id}
          room={room}
          opening={opening}
          yOffset={yOffset}
          onSelect={onSelect}
        />
      ))}
      {room.furniture.map((item) => (
        <FurnitureBox key={item.id} room={room} item={item} yOffset={yOffset} onSelect={onSelect} />
      ))}
      {room.lightFixtures.map((light) => (
        <RoomLight
          key={light.id}
          room={room}
          fixture={light}
          yOffset={yOffset}
          floorHeight={room.wallHeight}
          onSelect={onSelect}
        />
      ))}
    </group>
  );
}

/**
 * A simple placeable item — one colored box, not a 3D model. `item.x`/`z` are
 * room-relative (offset from the room's own origin corner), unlike rooms/
 * fixtures which use absolute floor-plan coordinates — this mirrors how
 * openings are relative to their wall. See docs/prd/house.md.
 */
function FurnitureBox({
  room,
  item,
  yOffset,
  onSelect,
}: {
  room: RoomModel;
  item: FurnitureModel;
  yOffset: number;
  onSelect?: (selection: HouseSelection) => void;
}) {
  const rotY = (item.rotationDegrees * Math.PI) / 180;
  const color = item.color ?? FURNITURE_CATEGORY_COLORS[item.category];
  const materialProps = item.material ? MATERIAL_PRESETS[item.material] : FURNITURE_MATERIAL_PROPS;

  return (
    <group position={[room.x + item.x, yOffset, room.z + item.z]} rotation={[0, rotY, 0]}>
      <mesh
        castShadow
        receiveShadow
        position={[item.width / 2, item.height / 2, item.depth / 2]}
        {...selectableProps(onSelect, { kind: "furniture", id: item.id })}
      >
        <boxGeometry args={[item.width, item.height, item.depth]} />
        <meshStandardMaterial color={color} {...materialProps} />
      </mesh>
    </group>
  );
}

/**
 * An actual light source — a small fixture marker plus a real `pointLight`
 * that illuminates the room, unlike `FixtureMarker` (plumbing/electrical
 * points, markers only). `fixture.x`/`z` are room-relative, same as
 * furniture. Mounting height defaults per `type` when not set.
 */
function RoomLight({
  room,
  fixture,
  yOffset,
  floorHeight,
  onSelect,
}: {
  room: RoomModel;
  fixture: LightFixtureModel;
  yOffset: number;
  floorHeight: number;
  onSelect?: (selection: HouseSelection) => void;
}) {
  const height = Math.min(fixture.height ?? DEFAULT_LIGHT_HEIGHT[fixture.type], floorHeight);
  const color = fixture.color ?? DEFAULT_LIGHT_COLOR;
  const intensity = fixture.intensity ?? DEFAULT_LIGHT_INTENSITY;
  const position: [number, number, number] = [
    room.x + fixture.x,
    yOffset + height,
    room.z + fixture.z,
  ];

  return (
    <group>
      <mesh
        castShadow
        position={position}
        {...selectableProps(onSelect, { kind: "lightFixture", id: fixture.id })}
      >
        <sphereGeometry args={[LIGHT_FIXTURE_MARKER_RADIUS, 12, 12]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.8}
          roughness={0.4}
        />
      </mesh>
      {/* No castShadow — each shadow-casting point light is a full extra
          shadow-map render pass, and a room can have several fixtures. The
          directional light (see Scene) is the only shadow caster. */}
      <pointLight position={position} color={color} intensity={intensity} distance={6} decay={2} />
    </group>
  );
}

/**
 * A door/window leaf, recessed inside its wall's real CSG-cut hole (see
 * `Wall`'s `cutoutGeometry`) rather than glued on top of a solid wall as a
 * flat external panel — the leaf sits centered in the wall's thickness, at
 * the same position/size the cutout used, so it reads as filling the hole.
 */
function OpeningPanel({
  room,
  opening,
  yOffset,
  onSelect,
}: {
  room: RoomModel;
  opening: OpeningModel;
  yOffset: number;
  onSelect?: (selection: HouseSelection) => void;
}) {
  const isDoor = opening.type === "door";
  const height = opening.height ?? (isDoor ? DEFAULT_DOOR_HEIGHT : DEFAULT_WINDOW_HEIGHT);
  const sill = opening.sillHeight ?? (isDoor ? DEFAULT_DOOR_SILL : DEFAULT_WINDOW_SILL);
  const panelY = yOffset + sill + height / 2;
  const color = OPENING_COLORS[opening.type];

  const materialProps = isDoor ? WALL_MATERIAL_PROPS : { roughness: 0.1, metalness: 0.1 };
  const selectProps = selectableProps(onSelect, { kind: "opening", id: opening.id });

  if (opening.wall === "north" || opening.wall === "south") {
    const centerX = room.x + opening.offset + opening.width / 2;
    const z = opening.wall === "north" ? room.z : room.z + room.depth;
    return (
      <mesh castShadow position={[centerX, panelY, z]} {...selectProps}>
        <boxGeometry args={[opening.width, height, OPENING_PANEL_THICKNESS]} />
        <meshStandardMaterial color={color} {...materialProps} />
      </mesh>
    );
  }

  const centerZ = room.z + opening.offset + opening.width / 2;
  const x = opening.wall === "west" ? room.x : room.x + room.width;
  return (
    <mesh castShadow position={[x, panelY, centerZ]} {...selectProps}>
      <boxGeometry args={[OPENING_PANEL_THICKNESS, height, opening.width]} />
      <meshStandardMaterial color={color} {...materialProps} />
    </mesh>
  );
}
