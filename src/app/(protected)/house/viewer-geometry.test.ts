import { describe, expect, it } from "vitest";
import {
  elevationCameraConfig,
  getWallGeometry,
  pitchedRoofGeometry,
  roofExtent,
  sceneBounds,
  stairFlightGeometry,
  stairRailSides,
  wallBoxSize,
} from "./viewer-geometry";

const room = { x: 1, z: 2, width: 4, depth: 3 };

describe("getWallGeometry", () => {
  it("places north and south walls along x at the room's z edges", () => {
    expect(getWallGeometry(room, "north")).toEqual({
      length: 4,
      centerX: 3,
      centerZ: 2,
      axis: "x",
    });
    expect(getWallGeometry(room, "south")).toEqual({
      length: 4,
      centerX: 3,
      centerZ: 5,
      axis: "x",
    });
  });

  it("places west and east walls along z at the room's x edges", () => {
    expect(getWallGeometry(room, "west")).toEqual({
      length: 3,
      centerX: 1,
      centerZ: 3.5,
      axis: "z",
    });
    expect(getWallGeometry(room, "east")).toEqual({
      length: 3,
      centerX: 5,
      centerZ: 3.5,
      axis: "z",
    });
  });
});

describe("wallBoxSize", () => {
  it("puts the length on the axis the wall follows", () => {
    expect(wallBoxSize("x", 4, 3, 0.15)).toEqual([4, 3, 0.15]);
    expect(wallBoxSize("z", 4, 3, 0.15)).toEqual([0.15, 3, 4]);
  });
});

describe("roof geometry", () => {
  const footprint = { minX: 0, maxX: 10, minZ: 0, maxZ: 6 };

  it("grows the footprint by the overhang", () => {
    expect(roofExtent(footprint)).toEqual({ width: 10.6, depth: 6.6, centerX: 5, centerZ: 3 });
  });

  it("runs the ridge along the longer axis", () => {
    const roof = pitchedRoofGeometry(footprint, 45);
    expect(roof.ridgeAlongX).toBe(true);
    expect(roof.ridgeLength).toBeCloseTo(10.6);
    expect(roof.tiltAngle).toBeCloseTo(Math.PI / 4);
  });

  it("falls back to the default pitch", () => {
    expect(pitchedRoofGeometry(footprint, null).tiltAngle).toBeCloseTo((30 * Math.PI) / 180);
  });
});

describe("stairs", () => {
  it("slopes from the lower to the upper floor", () => {
    const g = stairFlightGeometry({ run: 4, fromY: 0, toY: 3, rotationDegrees: 90 });
    expect(g.slantLength).toBeCloseTo(5);
    expect(g.tiltAngle).toBeCloseTo(Math.atan2(3, 4));
    expect(g.rotY).toBeCloseTo(Math.PI / 2);
  });

  it("maps the railing side to rail edges", () => {
    expect(stairRailSides("both")).toEqual([-1, 1]);
    expect(stairRailSides("left")).toEqual([-1]);
    expect(stairRailSides("right")).toEqual([1]);
    expect(stairRailSides("none")).toEqual([]);
    expect(stairRailSides(null)).toEqual([]);
  });
});

describe("elevationCameraConfig", () => {
  it("looks at each face from outside it", () => {
    expect(elevationCameraConfig("north", [1, 2, 3], 10).position).toEqual([1, 2, -7]);
    expect(elevationCameraConfig("south", [1, 2, 3], 10).position).toEqual([1, 2, 13]);
    expect(elevationCameraConfig("east", [1, 2, 3], 10).position).toEqual([11, 2, 3]);
    expect(elevationCameraConfig("west", [1, 2, 3], 10).position).toEqual([-9, 2, 3]);
  });
});

describe("sceneBounds", () => {
  it("defaults to 10m and the origin when there is no footprint", () => {
    expect(sceneBounds(null, 6)).toEqual({ size: 10, center: [0, 3, 0] });
  });

  it("uses the longer side but never less than 5m", () => {
    expect(sceneBounds({ minX: 0, maxX: 2, minZ: 0, maxZ: 3 }, 3).size).toBe(5);
    expect(sceneBounds({ minX: 0, maxX: 12, minZ: 0, maxZ: 3 }, 3)).toEqual({
      size: 12,
      center: [6, 1.5, 1.5],
    });
  });
});
