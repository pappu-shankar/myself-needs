// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", async () => (await import("@/test/fake-next")).nextHeaders);
vi.mock("next/navigation", async () => (await import("@/test/fake-next")).nextNavigation);
vi.mock("next/cache", async () => (await import("@/test/fake-next")).nextCache);

import {
  asUser,
  form,
  setupAdmin,
  setupMultiUserEnv,
  teardownMultiUserEnv,
} from "@/test/multi-user";
import { switchBrowser } from "@/test/fake-next";
import { createFloor } from "../service/floors";
import { createProject } from "../service/projects";
import { createRoom, getRoom } from "../service/rooms";
import { addFurnitureAction } from "./furniture";
import { addLightFixtureAction } from "./light-fixtures";
import { addRoomAction, setRoomGeometryAction, updateRoomAction } from "./rooms";
import { addWallStyleAction } from "./wall-styles";

beforeAll(async () => {
  setupMultiUserEnv();
  await setupAdmin("admin");
  switchBrowser("admin");
});
afterAll(teardownMultiUserEnv);

/** A room saved before colours were checked. */
function legacyRoom() {
  return asUser("admin", () => {
    const project = createProject({ name: "Home", roofType: "flat" });
    const floor = createFloor({ projectId: project.id, name: "Ground", level: 0, floorHeight: 3 });
    return createRoom({
      floorId: floor.id,
      name: "Den",
      type: "other",
      x: 0,
      z: 0,
      width: 3,
      depth: 3,
      color: "sky blue",
      notes: "keep",
    });
  });
}

describe("house colours", () => {
  it("refuses text that is not a hex colour, in every form", async () => {
    const room = await legacyRoom();
    const base = { name: "Thing", x: "0", z: "0", color: "red" };
    const refused = [
      await addRoomAction(
        {},
        form({ ...base, floorId: String(room.floorId), type: "other", width: "2", depth: "2" }),
      ),
      await addFurnitureAction(
        {},
        form({
          ...base,
          roomId: String(room.id),
          category: "bed",
          width: "1",
          depth: "1",
          height: "1",
        }),
      ),
      await addLightFixtureAction({}, form({ ...base, roomId: String(room.id), type: "wall" })),
      await addWallStyleAction(
        {},
        form({ roomId: String(room.id), wall: "north", style: "painted", color: "red" }),
      ),
    ];
    for (const state of refused) expect(state.fieldErrors?.color?.[0]).toContain("#rrggbb");
  });

  it("moves a room with a legacy colour without touching the rest", async () => {
    const room = await legacyRoom();

    const state = await setRoomGeometryAction({ id: room.id, x: 1, z: 2, width: 3, depth: 4 });

    expect(state.error).toBeUndefined();
    expect(await asUser("admin", () => getRoom(room.id))).toMatchObject({
      x: 1,
      z: 2,
      depth: 4,
      color: "sky blue",
      notes: "keep",
    });
  });

  it("lets a legacy colour be replaced or cleared", async () => {
    const room = await legacyRoom();
    const values = {
      id: String(room.id),
      floorId: String(room.floorId),
      name: "Den",
      type: "other",
      width: "3",
      depth: "3",
    };

    await updateRoomAction({}, form({ ...values, color: "#A2D2FF" }));
    expect((await asUser("admin", () => getRoom(room.id)))?.color).toBe("#A2D2FF");
    await updateRoomAction({}, form({ ...values, color: "" }));
    expect((await asUser("admin", () => getRoom(room.id)))?.color).toBeNull();
  });
});
