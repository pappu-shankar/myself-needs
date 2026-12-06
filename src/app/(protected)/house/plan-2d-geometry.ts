import type { WallSide } from "@/modules/house/contracts";

/**
 * Pure geometry for the 2D CAD-style plan view (`floor-plan-2d.tsx`) — same
 * reason this lives in the app layer rather than `modules/house/service/` as
 * `wall-cutout.ts`: importing a runtime value from the house module's barrel
 * (or any file it transitively imports) would pull the native SQLite binding
 * into the client bundle. `computePlanFootprint` intentionally duplicates
 * `computeFootprint`'s math (service/model.ts) rather than importing it,
 * for the same reason.
 */

export interface Footprint2D {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function computePlanFootprint(
  rooms: { x: number; z: number; width: number; depth: number }[],
): Footprint2D | null {
  const [first, ...rest] = rooms;
  if (!first) return null;
  const initial: Footprint2D = {
    minX: first.x,
    minY: first.z,
    maxX: first.x + first.width,
    maxY: first.z + first.depth,
  };
  return rest.reduce<Footprint2D>(
    (acc, r) => ({
      minX: Math.min(acc.minX, r.x),
      minY: Math.min(acc.minY, r.z),
      maxX: Math.max(acc.maxX, r.x + r.width),
      maxY: Math.max(acc.maxY, r.z + r.depth),
    }),
    initial,
  );
}

export interface Segment2D {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** Where an opening's indicator segment sits along its room's outline, in plan (x/z) coordinates — same wall/offset convention as `getWallGeometry` in house-viewer.tsx. */
export function computeOpeningSegment(
  room: { x: number; z: number; width: number; depth: number },
  opening: { wall: WallSide; offset: number; width: number },
): Segment2D {
  switch (opening.wall) {
    case "north":
      return {
        x1: room.x + opening.offset,
        y1: room.z,
        x2: room.x + opening.offset + opening.width,
        y2: room.z,
      };
    case "south":
      return {
        x1: room.x + opening.offset,
        y1: room.z + room.depth,
        x2: room.x + opening.offset + opening.width,
        y2: room.z + room.depth,
      };
    case "west":
      return {
        x1: room.x,
        y1: room.z + opening.offset,
        x2: room.x,
        y2: room.z + opening.offset + opening.width,
      };
    case "east":
      return {
        x1: room.x + room.width,
        y1: room.z + opening.offset,
        x2: room.x + room.width,
        y2: room.z + opening.offset + opening.width,
      };
  }
}

export interface Rect2D {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Two free-drawn corners, in either order, into a top-left-origin rect. */
export function normalizeRect(x1: number, y1: number, x2: number, y2: number): Rect2D {
  return {
    x: Math.min(x1, x2),
    y: Math.min(y1, y2),
    width: Math.abs(x2 - x1),
    height: Math.abs(y2 - y1),
  };
}

/** Rounds to the nearest grid step (default 0.1m, matching this app's meters convention) — used when dragging/drawing/resizing so saved dimensions stay clean numbers. */
export function snapToGrid(value: number, gridSize = 0.1): number {
  return Math.round(value / gridSize) * gridSize;
}

export interface PlanRoomRect {
  id: number;
  x: number;
  z: number;
  width: number;
  depth: number;
}

/** The last room (in list order) whose rect contains the point — matches how overlapping rects would visually stack, back-to-front. */
export function findRoomAt<T extends PlanRoomRect>(
  rooms: T[],
  x: number,
  y: number,
): T | undefined {
  return [...rooms]
    .reverse()
    .find((r) => x >= r.x && x <= r.x + r.width && y >= r.z && y <= r.z + r.depth);
}

/**
 * Where an item of `size`, dropped with its centre at plan point (x, y), sits
 * in its room: room-relative and clamped so its box stays inside the room.
 */
export function placeInRoom(
  room: PlanRoomRect,
  size: { width: number; depth: number },
  x: number,
  y: number,
): { x: number; z: number } {
  return {
    x: Math.min(Math.max(x - room.x - size.width / 2, 0), Math.max(room.width - size.width, 0)),
    z: Math.min(Math.max(y - room.z - size.depth / 2, 0), Math.max(room.depth - size.depth, 0)),
  };
}

/** A room moved by (dx, dy) or, for a resize, grown by it (never below `minSize`). */
export function applyRoomDrag<T extends PlanRoomRect>(
  room: T,
  kind: "move" | "resize",
  dx: number,
  dy: number,
  minSize: number,
): T {
  if (kind === "move") return { ...room, x: room.x + dx, z: room.z + dy };
  return {
    ...room,
    width: Math.max(room.width + dx, minSize),
    depth: Math.max(room.depth + dy, minSize),
  };
}
