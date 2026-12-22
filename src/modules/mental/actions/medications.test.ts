// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", async () => (await import("@/test/fake-next")).nextHeaders);
vi.mock("next/navigation", async () => (await import("@/test/fake-next")).nextNavigation);
vi.mock("next/cache", async () => (await import("@/test/fake-next")).nextCache);

import { switchBrowser } from "@/test/fake-next";
import {
  asUser,
  form,
  inviteAndJoin,
  setupAdmin,
  setupMultiUserEnv,
  teardownMultiUserEnv,
} from "@/test/multi-user";
import { VIEWER_READ_ONLY_MESSAGE } from "@/modules/core/action/define-action";
import {
  createSpaceAction,
  inviteMemberAction,
  switchVaultAction,
} from "@/modules/core/spaces/actions";
import { getMedications } from "../service/medications";
import { addMedicationAction, logDoseAction, logDoseInstantAction } from "./medications";

beforeEach(() => {
  setupMultiUserEnv();
  vi.spyOn(console, "info").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  teardownMultiUserEnv();
});

/** Leaves "bob" looking at alice's space as a viewer. */
async function joinAsViewer() {
  const admin = await setupAdmin("alice");
  await inviteAndJoin(admin, "bob");
  switchBrowser("alice");
  const { data } = await createSpaceAction({}, form({ name: "Household" }));
  await inviteMemberAction({}, form({ spaceId: data!.id, username: "bob", role: "viewer" }));
  switchBrowser("bob");
  await switchVaultAction({ kind: "space", id: data!.id });
}

const medication = { name: "Sertraline", startDate: "2026-01-01" };

describe("mental actions", () => {
  it("stores blank optional fields as null", async () => {
    await setupAdmin("alice");

    const state = await addMedicationAction(
      {},
      form({ ...medication, dosage: "", frequency: "", endDate: "", notes: "" }),
    );

    expect(state).toEqual({ ok: true });
    expect((await asUser("alice", () => getMedications()))[0]).toMatchObject({
      dosage: null,
      frequency: null,
      endDate: null,
      notes: null,
    });
  });

  it("reports missing fields and business-rule failures as state", async () => {
    await setupAdmin("alice");

    expect((await addMedicationAction({}, form({ ...medication, startDate: "" }))).error).toBe(
      "Start date is required",
    );
    expect((await logDoseAction({}, form({ medicationId: "", date: "" }))).error).toBe(
      "Invalid dose log",
    );
    expect((await logDoseAction({}, form({ medicationId: "999", date: "2026-01-02" }))).error).toBe(
      "The medication no longer exists.",
    );
  });

  it("logs a dose from a plain object and refuses a viewer", async () => {
    await joinAsViewer();
    expect((await logDoseInstantAction({ medicationId: 1, date: "2026-01-02" })).error).toBe(
      VIEWER_READ_ONLY_MESSAGE,
    );
    expect((await logDoseInstantAction({ medicationId: 999, date: "" })).error).toBe(
      VIEWER_READ_ONLY_MESSAGE,
    );
  });

  it("refuses a space viewer's writes", async () => {
    await joinAsViewer();

    const state = await addMedicationAction({}, form(medication));

    expect(state.error).toBe(VIEWER_READ_ONLY_MESSAGE);
    expect(await asUser("bob", () => getMedications())).toEqual([]);
  });
});
