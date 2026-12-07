import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { countQueries, setupTestDb, teardownTestDb } from "@/test/db";
import { createFloor } from "./floors";
import { createFurniture } from "./furniture";
import { createOpening } from "./openings";
import { createProject } from "./projects";
import { createRoom } from "./rooms";
import { getHouseModel, getHouseWorkspace } from "./workspace";

beforeEach(setupTestDb);
afterEach(teardownTestDb);

function addHouse(name: string, floorCount: number, roomsPerFloor: number) {
  const project = createProject({ name });
  for (let level = 0; level < floorCount; level++) {
    const floor = createFloor({ projectId: project.id, name: `Floor ${level}`, level });
    for (let n = 0; n < roomsPerFloor; n++) {
      const room = createRoom({
        floorId: floor.id,
        // Names run backwards, so name order differs from insertion order.
        name: `Room ${roomsPerFloor - n}`,
        type: "bedroom",
        width: 3,
        depth: 3,
      });
      createOpening({ roomId: room.id, wall: "north", type: "door", width: 1 });
      createFurniture({
        roomId: room.id,
        name: "Bed",
        category: "bed",
        width: 2,
        depth: 1.6,
        height: 0.5,
      });
    }
  }
  return project;
}

describe("getHouseWorkspace", () => {
  it("runs the same number of queries however many rows there are", () => {
    addHouse("Small", 1, 1);
    const small = countQueries(getHouseWorkspace);

    addHouse("Big", 3, 4);
    addHouse("Bigger", 4, 5);

    expect(countQueries(getHouseWorkspace)).toBe(small);
  });

  it("groups rows under their own parent, with empty lists where there is nothing", () => {
    const home = addHouse("Home", 2, 2);
    const empty = createProject({ name: "Empty" });

    const workspace = getHouseWorkspace();
    const [ground, upper] = workspace.floorsByProject[home.id];

    expect(workspace.floorsByProject[empty.id]).toEqual([]);
    expect(workspace.stairsByProject[home.id]).toEqual([]);
    expect(workspace.fixturesByFloor[ground.id]).toEqual([]);
    expect(workspace.roomsByFloor[upper.id].map((r) => r.name)).toEqual(["Room 1", "Room 2"]);
    for (const room of workspace.roomsByFloor[ground.id]) {
      expect(workspace.openingsByRoom[room.id]).toHaveLength(1);
      expect(workspace.lightFixturesByRoom[room.id]).toEqual([]);
    }
  });

  it("builds the same model as loading one project on its own", () => {
    const first = addHouse("First", 2, 2);
    const second = addHouse("Second", 1, 3);

    const { modelByProject } = getHouseWorkspace();

    expect(modelByProject[first.id]).toEqual(getHouseModel(first.id));
    expect(modelByProject[second.id]).toEqual(getHouseModel(second.id));
    expect(modelByProject[second.id].floors[0].rooms.map((r) => r.name)).toEqual([
      "Room 3",
      "Room 2",
      "Room 1",
    ]);
  });
});
