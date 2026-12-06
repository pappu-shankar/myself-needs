"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { Brush, Evaluator, SUBTRACTION } from "three-bvh-csg";
import type { RoomModel } from "@/modules/house";
import type { WallSide } from "@/modules/house/contracts";
import { computeOpeningCutout } from "./wall-cutout";
import type { HouseSelection } from "./selection";
import { selectableProps } from "./viewer-select";
import { getWallGeometry } from "./viewer-geometry";
import {
  DEFAULT_DOOR_HEIGHT,
  DEFAULT_DOOR_SILL,
  DEFAULT_RAILING_HEIGHT,
  DEFAULT_WINDOW_HEIGHT,
  DEFAULT_WINDOW_SILL,
  MATERIAL_PRESETS,
  RAILING_COLOR,
  RAILING_KICK_HEIGHT,
  RAILING_MATERIAL_PROPS,
  RAIL_BAR_THICKNESS,
  ROOM_TYPE_COLORS,
  WALL_MATERIAL_PROPS,
  WALL_THICKNESS,
} from "./viewer-constants";

/**
 * One of a room's 4 walls — solid (in the room's default color) unless
 * overridden via `room.wallStyles`: `open` (no wall), `railing` (a low kick
 * wall + a rail on posts), or `painted` (still solid, just a different
 * color). A railing wall is a v1 approximation (no individual balusters),
 * used for balcony edges and open-concept landings/hallways overlooking a
 * floor below. See docs/prd/house.md.
 *
 * A wall with openings gets a real CSG-cut hole (via `three-bvh-csg`) rather
 * than a solid box with a panel glued on top — see `cutoutGeometry` below and
 * `OpeningPanel`. A wall with no openings skips CSG entirely and renders the
 * plain box it always has, since `Evaluator.evaluate` isn't free.
 */
export function Wall({
  room,
  wall,
  yOffset,
  onSelect,
}: {
  room: RoomModel;
  wall: WallSide;
  yOffset: number;
  onSelect?: (selection: HouseSelection) => void;
}) {
  const geo = getWallGeometry(room, wall);
  // Last match wins if more than one row exists for this wall — see wall-styles.ts.
  const override = room.wallStyles.filter((w) => w.wall === wall).at(-1);
  const color =
    (override?.style === "painted" ? override.color : null) ??
    room.color ??
    ROOM_TYPE_COLORS[room.type];
  const materialProps = room.material ? MATERIAL_PRESETS[room.material] : WALL_MATERIAL_PROPS;
  const wallOpenings = useMemo(
    () => room.openings.filter((o) => o.wall === wall),
    [room.openings, wall],
  );

  const cutoutGeometry = useMemo(() => {
    if (wallOpenings.length === 0) return null;

    const wallSize: [number, number, number] =
      geo.axis === "x"
        ? [geo.length, room.wallHeight, WALL_THICKNESS]
        : [WALL_THICKNESS, room.wallHeight, geo.length];
    const wallBrush = new Brush(new THREE.BoxGeometry(...wallSize));
    wallBrush.position.set(geo.centerX, yOffset + room.wallHeight / 2, geo.centerZ);
    wallBrush.updateMatrixWorld(true);

    const evaluator = new Evaluator();
    let result: Brush = wallBrush;
    for (const opening of wallOpenings) {
      const isDoor = opening.type === "door";
      const cutout = computeOpeningCutout({
        axis: geo.axis,
        centerX: geo.centerX,
        centerZ: geo.centerZ,
        roomX: room.x,
        roomZ: room.z,
        offset: opening.offset,
        width: opening.width,
        height: opening.height ?? (isDoor ? DEFAULT_DOOR_HEIGHT : DEFAULT_WINDOW_HEIGHT),
        sillHeight: opening.sillHeight ?? (isDoor ? DEFAULT_DOOR_SILL : DEFAULT_WINDOW_SILL),
        wallThickness: WALL_THICKNESS,
        wallHeight: room.wallHeight,
        yOffset,
      });
      const cutoutBrush = new Brush(new THREE.BoxGeometry(...cutout.size));
      cutoutBrush.position.set(...cutout.position);
      cutoutBrush.updateMatrixWorld(true);
      result = evaluator.evaluate(result, cutoutBrush, SUBTRACTION);
    }
    return result.geometry;
  }, [
    wallOpenings,
    geo.axis,
    geo.centerX,
    geo.centerZ,
    geo.length,
    room.wallHeight,
    room.x,
    room.z,
    yOffset,
  ]);

  // Three.js BufferGeometry isn't garbage-collected automatically — dispose
  // the previous CSG result whenever a new one replaces it (or on unmount).
  useEffect(() => () => cutoutGeometry?.dispose(), [cutoutGeometry]);

  if (override?.style === "open") return null;

  if (override?.style === "railing") {
    const railingHeight = override.railingHeight ?? DEFAULT_RAILING_HEIGHT;
    const kickHeight = Math.min(RAILING_KICK_HEIGHT, railingHeight);
    const postOffset = geo.length / 2 - RAIL_BAR_THICKNESS / 2;
    return (
      <group>
        <mesh
          castShadow
          receiveShadow
          position={[geo.centerX, yOffset + kickHeight / 2, geo.centerZ]}
        >
          <boxGeometry
            args={
              geo.axis === "x"
                ? [geo.length, kickHeight, WALL_THICKNESS]
                : [WALL_THICKNESS, kickHeight, geo.length]
            }
          />
          <meshStandardMaterial color={color} {...WALL_MATERIAL_PROPS} />
        </mesh>
        <mesh castShadow position={[geo.centerX, yOffset + railingHeight, geo.centerZ]}>
          <boxGeometry
            args={
              geo.axis === "x"
                ? [geo.length, RAIL_BAR_THICKNESS, RAIL_BAR_THICKNESS]
                : [RAIL_BAR_THICKNESS, RAIL_BAR_THICKNESS, geo.length]
            }
          />
          <meshStandardMaterial color={RAILING_COLOR} {...RAILING_MATERIAL_PROPS} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh
            key={side}
            castShadow
            position={[
              geo.axis === "x" ? geo.centerX + side * postOffset : geo.centerX,
              yOffset + railingHeight / 2,
              geo.axis === "z" ? geo.centerZ + side * postOffset : geo.centerZ,
            ]}
          >
            <boxGeometry args={[RAIL_BAR_THICKNESS, railingHeight, RAIL_BAR_THICKNESS]} />
            <meshStandardMaterial color={RAILING_COLOR} {...RAILING_MATERIAL_PROPS} />
          </mesh>
        ))}
      </group>
    );
  }

  if (cutoutGeometry) {
    return (
      <mesh
        castShadow
        receiveShadow
        geometry={cutoutGeometry}
        {...selectableProps(onSelect, { kind: "room", id: room.id })}
      >
        <meshStandardMaterial color={color} {...materialProps} />
      </mesh>
    );
  }

  return (
    <mesh
      castShadow
      receiveShadow
      position={[geo.centerX, yOffset + room.wallHeight / 2, geo.centerZ]}
      {...selectableProps(onSelect, { kind: "room", id: room.id })}
    >
      <boxGeometry
        args={
          geo.axis === "x"
            ? [geo.length, room.wallHeight, WALL_THICKNESS]
            : [WALL_THICKNESS, room.wallHeight, geo.length]
        }
      />
      <meshStandardMaterial color={color} {...materialProps} />
    </mesh>
  );
}
