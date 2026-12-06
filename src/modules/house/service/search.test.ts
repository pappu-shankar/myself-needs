import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { countQueries, setupTestDb, teardownTestDb } from "@/test/db";
import { createProject } from "./projects";
import { createFloor } from "./floors";
import { createRoom } from "./rooms";
import { createFurniture } from "./furniture";
import { searchHouse } from "./search";

beforeEach(setupTestDb);
afterEach(teardownTestDb);

function seedRoom() {
  const project = createProject({ name: "Lake House" });
  const floor = createFloor({ projectId: project.id, name: "Ground floor" });
  const room = createRoom({
    floorId: floor.id,
    name: "Kitchen",
    type: "kitchen",
    width: 4,
    depth: 3,
  });
  return { project, floor, room };
}

describe("house search", () => {
  it("finds projects, floors and rooms by name, case-insensitively", () => {
    const { project, floor, room } = seedRoom();

    expect(searchHouse("LAKE")).toEqual([
      {
        type: "house_project",
        id: project.id,
        label: "Lake House",
        subtitle: undefined,
        href: "/house",
      },
    ]);
    expect(searchHouse("ground")).toEqual([
      expect.objectContaining({ type: "house_floor", id: floor.id }),
    ]);
    expect(searchHouse("kitchen")).toEqual([
      expect.objectContaining({ type: "room", id: room.id, subtitle: "kitchen" }),
    ]);
  });

  it("finds furniture by name", () => {
    const { room } = seedRoom();
    const sofa = createFurniture({
      roomId: room.id,
      name: "Corner sofa",
      category: "sofa",
      width: 2,
      depth: 1,
      height: 1,
    });

    expect(searchHouse("sofa")).toEqual([
      expect.objectContaining({ type: "house_furniture", id: sofa.id }),
    ]);
  });

  it("returns nothing for no match or a blank query", () => {
    seedRoom();

    expect(searchHouse("zzz")).toEqual([]);
    expect(searchHouse(" ")).toEqual([]);
  });

  it("caps rooms at 8 and the query count does not grow with rows", () => {
    const { floor } = seedRoom();
    const add = (from: number, to: number) => {
      for (let i = from; i < to; i++) {
        createRoom({
          floorId: floor.id,
          name: `Bedroom ${i}`,
          type: "bedroom",
          width: 3,
          depth: 3,
        });
      }
    };
    add(0, 2);
    const few = countQueries(() => searchHouse("bedroom"));
    add(2, 20);
    let results: ReturnType<typeof searchHouse> = [];
    const many = countQueries(() => {
      results = searchHouse("bedroom");
    });

    expect(many).toBe(few);
    expect(results).toHaveLength(8);
  });
});
