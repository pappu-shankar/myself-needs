// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", async () => (await import("@/test/fake-next")).nextHeaders);
vi.mock("next/navigation", async () => (await import("@/test/fake-next")).nextNavigation);
vi.mock("next/cache", async () => (await import("@/test/fake-next")).nextCache);

import { VIEWER_READ_ONLY_MESSAGE } from "@/modules/core/action/define-action";
import {
  createSpaceAction,
  inviteMemberAction,
  switchVaultAction,
} from "@/modules/core/spaces/actions";
import { switchBrowser } from "@/test/fake-next";
import {
  asUser,
  form,
  inviteAndJoin,
  setupAdmin,
  setupMultiUserEnv,
  teardownMultiUserEnv,
} from "@/test/multi-user";
import { getFloorsForProject } from "../service/floors";
import { getOpeningsForRoom } from "../service/openings";
import { getProjects } from "../service/projects";
import { getRoom } from "../service/rooms";
import { getStairsForProject } from "../service/stairs";
import { addFloorAction } from "./floors";
import { addOpeningAction } from "./openings";
import { addProjectAction, updateProjectAction } from "./projects";
import { addRoomAction, updateRoomAction } from "./rooms";
import { addStairAction } from "./stairs";

let admin: Awaited<ReturnType<typeof setupAdmin>>;

beforeAll(async () => {
  setupMultiUserEnv();
  admin = await setupAdmin("admin");
});
afterAll(teardownMultiUserEnv);

/** Reads from the signed-in user's vault. */
function read<T>(work: () => T): Promise<T> {
  return asUser("admin", () => work());
}

let houses = 0;

async function addRoom(values: Record<string, string> = {}) {
  // A project per call, so tests don't see each other's rows.
  const name = `Home ${++houses}`;
  switchBrowser("admin");
  await addProjectAction({}, form({ name, roofType: "flat" }));
  const projectId = await read(() => getProjects().find((p) => p.name === name)!.id);
  await addFloorAction(
    {},
    form({ projectId: String(projectId), name: "Ground", level: "0", floorHeight: "3" }),
  );
  const floorId = await read(() => getFloorsForProject(projectId)[0].id);
  const state = await addRoomAction(
    {},
    form({
      floorId: String(floorId),
      name: "Bedroom",
      type: "bedroom",
      width: "3",
      depth: "4",
      ...values,
    }),
  );
  return { projectId, floorId, state };
}

describe("house actions", () => {
  it("returns the new room's id and stores blank optional fields as null", async () => {
    const { state } = await addRoom({
      x: "",
      z: "",
      wallHeight: "",
      color: "",
      material: "",
      notes: "",
    });

    expect(state).toEqual({ ok: true, data: { id: expect.any(Number) } });
    await expect(read(() => getRoom(state.data!.id))).resolves.toMatchObject({
      x: 0,
      z: 0,
      wallHeight: null,
      color: null,
      material: null,
      notes: null,
    });
  });

  it("replaces the whole row on update, so a cleared field is cleared", async () => {
    const { floorId, state } = await addRoom({ notes: "North facing", wallHeight: "2.7" });
    const id = state.data!.id;

    const updated = await updateRoomAction(
      {},
      form({
        id: String(id),
        floorId: String(floorId),
        name: "Study",
        type: "other",
        width: "2",
        depth: "2",
        notes: "",
      }),
    );

    expect(updated).toEqual({ ok: true, data: { id } });
    await expect(read(() => getRoom(id))).resolves.toMatchObject({
      name: "Study",
      notes: null,
      wallHeight: null,
    });
  });

  it.each([
    [{ name: "" }, "Name is required"],
    [{ width: "" }, "Must be greater than 0"],
    [{ depth: "-1" }, "Must be greater than 0"],
  ])("refuses a room with %o", async (values, message) => {
    const { state } = await addRoom(values);

    expect(state.error).toBe(message);
  });

  it("treats a blank floor level as the ground floor", async () => {
    const { projectId } = await addRoom();

    const state = await addFloorAction(
      {},
      form({ projectId: String(projectId), name: "Blank level", level: "", floorHeight: "3" }),
    );

    expect(state).toEqual({ ok: true });
    const floors = await read(() => getFloorsForProject(projectId));
    expect(floors.find((f) => f.name === "Blank level")).toMatchObject({ level: 0 });
  });

  it("defaults a stair's blank rotation and railing", async () => {
    const { projectId, floorId } = await addRoom();

    const added = await addStairAction(
      {},
      form({
        projectId: String(projectId),
        fromFloorId: String(floorId),
        toFloorId: String(floorId),
        name: "Flight",
        width: "1",
        run: "3",
        rotationDegrees: "",
        railingSide: "",
      }),
    );

    expect(added).toEqual({ ok: true });
    await expect(read(() => getStairsForProject(projectId))).resolves.toMatchObject([
      {
        x: 0,
        z: 0,
        rotationDegrees: 0,
        railingSide: "both",
        railingHeight: null,
      },
    ]);
  });

  it("only accepts an opening style that suits its type", async () => {
    const { state: room } = await addRoom();
    const opening = { roomId: String(room.data!.id), wall: "north", width: "1" };

    const mismatch = await addOpeningAction(
      {},
      form({ ...opening, type: "door", style: "casement" }),
    );
    const unstyled = await addOpeningAction(
      {},
      form({ ...opening, type: "window", style: "", sillHeight: "0" }),
    );

    expect(mismatch.error).toBe("Style doesn't match the opening type");
    expect(unstyled).toEqual({ ok: true });
    await expect(read(() => getOpeningsForRoom(room.data!.id))).resolves.toMatchObject([
      { style: null, offset: 0, sillHeight: 0 },
    ]);
  });

  it("reports a missing row as not found", async () => {
    switchBrowser("admin");

    const state = await updateProjectAction(
      {},
      form({ id: "999", name: "Gone", roofType: "flat" }),
    );

    expect(state).toMatchObject({ error: "The project no longer exists.", code: "not_found" });
  });

  it("refuses a space viewer without writing", async () => {
    await inviteAndJoin(admin, "bob");
    switchBrowser("admin");
    const space = await createSpaceAction({}, form({ name: "Household" }));
    const spaceId = space.data!.id;
    await inviteMemberAction({}, form({ spaceId, username: "bob", role: "viewer" }));
    switchBrowser("bob");
    await switchVaultAction({ kind: "space", id: spaceId });

    const state = await addProjectAction({}, form({ name: "Not allowed", roofType: "flat" }));

    expect(state.error).toBe(VIEWER_READ_ONLY_MESSAGE);
    await expect(asUser("bob", () => getProjects())).resolves.toEqual([]);
  });
});
