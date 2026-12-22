import type { WallSide } from "@/modules/house/contracts";
import { DEFAULT_ROOF_PITCH_DEGREES, ROOF_OVERHANG } from "./viewer-constants";

/** Pure geometry for the 3D view — no Three.js, so it is unit-tested directly. */

export interface WallGeometry {
  length: number;
  centerX: number;
  centerZ: number;
  /** Which world axis the wall runs along — the other axis is its thickness direction. */
  axis: "x" | "z";
}

export function getWallGeometry(
  room: { x: number; z: number; width: number; depth: number },
  wall: WallSide,
): WallGeometry {
  const cx = room.x + room.width / 2;
  const cz = room.z + room.depth / 2;
  switch (wall) {
    case "north":
      return { length: room.width, centerX: cx, centerZ: room.z, axis: "x" };
    case "south":
      return { length: room.width, centerX: cx, centerZ: room.z + room.depth, axis: "x" };
    case "west":
      return { length: room.depth, centerX: room.x, centerZ: cz, axis: "z" };
    case "east":
      return { length: room.depth, centerX: room.x + room.width, centerZ: cz, axis: "z" };
  }
}

/** Box dimensions of a wall run: its length along the axis it follows, thickness across. */
export function wallBoxSize(
  axis: "x" | "z",
  length: number,
  height: number,
  thickness: number,
): [number, number, number] {
  return axis === "x" ? [length, height, thickness] : [thickness, height, length];
}

export interface Footprint3D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** Overall roof size and centre: the footprint grown by the eave overhang on every side. */
export function roofExtent(footprint: Footprint3D) {
  return {
    width: footprint.maxX - footprint.minX + ROOF_OVERHANG * 2,
    depth: footprint.maxZ - footprint.minZ + ROOF_OVERHANG * 2,
    centerX: (footprint.minX + footprint.maxX) / 2,
    centerZ: (footprint.minZ + footprint.maxZ) / 2,
  };
}

/** A gabled roof's panel dimensions: the ridge runs along the footprint's longer axis. */
export function pitchedRoofGeometry(
  footprint: Footprint3D,
  pitchDegrees: number | null | undefined,
) {
  const { width, depth, centerX, centerZ } = roofExtent(footprint);
  const ridgeAlongX = width >= depth;
  const halfSpan = (ridgeAlongX ? depth : width) / 2;
  const ridgeLength = ridgeAlongX ? width : depth;
  const pitch = pitchDegrees ?? DEFAULT_ROOF_PITCH_DEGREES;
  const rise = halfSpan * Math.tan((pitch * Math.PI) / 180);
  return {
    centerX,
    centerZ,
    ridgeAlongX,
    ridgeLength,
    slantLength: Math.sqrt(halfSpan * halfSpan + rise * rise),
    tiltAngle: Math.atan2(rise, halfSpan),
  };
}

/** One straight stair flight's slope: the tilted length, angle and rotation about the vertical axis. */
export function stairFlightGeometry(stair: {
  run: number;
  fromY: number;
  toY: number;
  rotationDegrees: number;
}) {
  const rise = stair.toY - stair.fromY;
  return {
    slantLength: Math.sqrt(stair.run * stair.run + rise * rise),
    tiltAngle: Math.atan2(rise, stair.run),
    rotY: (stair.rotationDegrees * Math.PI) / 180,
  };
}

/** Which lengthwise edges (-1 left, 1 right) of a flight carry a rail. */
export function stairRailSides(railingSide: string | null | undefined): number[] {
  if (railingSide === "both") return [-1, 1];
  if (railingSide === "left") return [-1];
  if (railingSide === "right") return [1];
  return [];
}

export type ElevationDirection = "north" | "south" | "east" | "west";

/** Camera position and rotation for a fixed elevation look at one exterior face. */
export function elevationCameraConfig(
  direction: ElevationDirection,
  center: [number, number, number],
  dist: number,
): { position: [number, number, number]; rotation: [number, number, number] } {
  const [cx, cy, cz] = center;
  switch (direction) {
    case "north":
      return { position: [cx, cy, cz - dist], rotation: [0, Math.PI, 0] };
    case "south":
      return { position: [cx, cy, cz + dist], rotation: [0, 0, 0] };
    case "east":
      return { position: [cx + dist, cy, cz], rotation: [0, Math.PI / 2, 0] };
    case "west":
      return { position: [cx - dist, cy, cz], rotation: [0, -Math.PI / 2, 0] };
  }
}

/** Scene size (the footprint's longer side, at least 5m; 10 when empty) and the point the camera looks at. */
export function sceneBounds(
  footprint: Footprint3D | null | undefined,
  roofBaseY: number,
): { size: number; center: [number, number, number] } {
  const size = footprint
    ? Math.max(footprint.maxX - footprint.minX, footprint.maxZ - footprint.minZ, 5)
    : 10;
  const centerX = footprint ? (footprint.minX + footprint.maxX) / 2 : 0;
  const centerZ = footprint ? (footprint.minZ + footprint.maxZ) / 2 : 0;
  return { size, center: [centerX, roofBaseY / 2, centerZ] };
}
