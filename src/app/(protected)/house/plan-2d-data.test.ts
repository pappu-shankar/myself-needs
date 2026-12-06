import { describe, expect, it } from "vitest";
import { furnitureFormData, roomFormData } from "./plan-2d-data";

describe("roomFormData", () => {
  it("round-trips every field a room update replaces", () => {
    const fd = roomFormData(7, {
      id: 3,
      name: "Study",
      type: "other",
      x: 1,
      z: 2,
      width: 3,
      depth: 4,
      wallHeight: 2.7,
      color: "#fff",
      material: "matte",
      notes: "north light",
    });
    expect(Object.fromEntries(fd)).toEqual({
      id: "3",
      floorId: "7",
      name: "Study",
      type: "other",
      x: "1",
      z: "2",
      width: "3",
      depth: "4",
      wallHeight: "2.7",
      color: "#fff",
      material: "matte",
      notes: "north light",
    });
  });

  it("omits the id for a new room and skips empty optionals", () => {
    const fd = roomFormData(7, {
      name: "New room",
      type: "other",
      x: 0,
      z: 0,
      width: 2,
      depth: 2,
      wallHeight: null,
      color: null,
      material: null,
      notes: null,
    });
    expect([...fd.keys()]).toEqual(["floorId", "name", "type", "x", "z", "width", "depth"]);
  });
});

describe("furnitureFormData", () => {
  it("carries the room id and size", () => {
    const fd = furnitureFormData(2, {
      name: "Bed",
      category: "bed",
      x: 0.5,
      z: 0.5,
      width: 2,
      depth: 1.6,
      height: 0.5,
    });
    expect(fd.get("roomId")).toBe("2");
    expect(fd.get("height")).toBe("0.5");
  });
});
