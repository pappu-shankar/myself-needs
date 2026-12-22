import { describe, expect, it } from "vitest";
import {
  computePlanFootprint,
  computeOpeningSegment,
  applyRoomDrag,
  findRoomAt,
  normalizeRect,
  placeInRoom,
  snapToGrid,
} from "./plan-2d-geometry";

describe("computePlanFootprint", () => {
  it("returns null for no rooms", () => {
    expect(computePlanFootprint([])).toBeNull();
  });

  it("computes the union bounding box across rooms", () => {
    const footprint = computePlanFootprint([
      { x: 0, z: 0, width: 4, depth: 3 },
      { x: 4, z: -1, width: 5, depth: 6 },
    ]);

    expect(footprint).toEqual({ minX: 0, minY: -1, maxX: 9, maxY: 5 });
  });
});

describe("computeOpeningSegment", () => {
  const room = { x: 2, z: 3, width: 5, depth: 4 };

  it("places a north-wall opening along the room's top edge", () => {
    expect(computeOpeningSegment(room, { wall: "north", offset: 1, width: 0.9 })).toEqual({
      x1: 3,
      y1: 3,
      x2: 3.9,
      y2: 3,
    });
  });

  it("places a south-wall opening along the room's bottom edge", () => {
    expect(computeOpeningSegment(room, { wall: "south", offset: 1, width: 0.9 })).toEqual({
      x1: 3,
      y1: 7,
      x2: 3.9,
      y2: 7,
    });
  });

  it("places a west-wall opening along the room's left edge", () => {
    expect(computeOpeningSegment(room, { wall: "west", offset: 0.5, width: 1.2 })).toEqual({
      x1: 2,
      y1: 3.5,
      x2: 2,
      y2: 4.7,
    });
  });

  it("places an east-wall opening along the room's right edge", () => {
    expect(computeOpeningSegment(room, { wall: "east", offset: 0.5, width: 1.2 })).toEqual({
      x1: 7,
      y1: 3.5,
      x2: 7,
      y2: 4.7,
    });
  });
});

describe("normalizeRect", () => {
  it("handles a drag from top-left to bottom-right", () => {
    expect(normalizeRect(1, 1, 4, 3)).toEqual({ x: 1, y: 1, width: 3, height: 2 });
  });

  it("handles a drag from bottom-right to top-left", () => {
    expect(normalizeRect(4, 3, 1, 1)).toEqual({ x: 1, y: 1, width: 3, height: 2 });
  });
});

describe("snapToGrid", () => {
  it("rounds to the nearest 0.1 by default", () => {
    expect(snapToGrid(1.24)).toBeCloseTo(1.2);
    expect(snapToGrid(1.26)).toBeCloseTo(1.3);
  });

  it("supports a custom grid size", () => {
    expect(snapToGrid(1.24, 0.5)).toBeCloseTo(1.0);
    expect(snapToGrid(1.26, 0.5)).toBeCloseTo(1.5);
  });
});

describe("findRoomAt", () => {
  const rooms = [
    { id: 1, x: 0, z: 0, width: 4, depth: 4 },
    { id: 2, x: 2, z: 2, width: 4, depth: 4 },
  ];

  it("prefers the later room where two overlap", () => {
    expect(findRoomAt(rooms, 3, 3)?.id).toBe(2);
    expect(findRoomAt(rooms, 1, 1)?.id).toBe(1);
  });

  it("returns undefined outside every room", () => {
    expect(findRoomAt(rooms, 10, 10)).toBeUndefined();
  });
});

describe("placeInRoom", () => {
  const room = { id: 1, x: 1, z: 1, width: 4, depth: 3 };

  it("centres the item on the drop point", () => {
    expect(placeInRoom(room, { width: 1, depth: 1 }, 3, 2.5)).toEqual({ x: 1.5, z: 1 });
  });

  it("keeps the item inside the room", () => {
    expect(placeInRoom(room, { width: 1, depth: 1 }, 0, 0)).toEqual({ x: 0, z: 0 });
    expect(placeInRoom(room, { width: 1, depth: 1 }, 9, 9)).toEqual({ x: 3, z: 2 });
  });

  it("pins an item larger than the room to its origin", () => {
    expect(placeInRoom(room, { width: 9, depth: 9 }, 3, 2)).toEqual({ x: 0, z: 0 });
  });
});

describe("applyRoomDrag", () => {
  const room = { id: 1, x: 1, z: 1, width: 4, depth: 3 };

  it("moves a room", () => {
    expect(applyRoomDrag(room, "move", 1, -1, 0.3)).toMatchObject({ x: 2, z: 0, width: 4 });
  });

  it("resizes a room but not below the minimum", () => {
    expect(applyRoomDrag(room, "resize", 1, 1, 0.3)).toMatchObject({ width: 5, depth: 4 });
    expect(applyRoomDrag(room, "resize", -9, -9, 0.3)).toMatchObject({ width: 0.3, depth: 0.3 });
  });
});
