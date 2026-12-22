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
import { getMedications, getRecentLogsForMedication } from "../service/medications";
import { getMetrics } from "../service/metrics";
import { addMedicationAction, logDoseAction, logDoseInstantAction } from "./medications";
import { addMetricAction } from "./metrics";

beforeEach(async () => {
  setupMultiUserEnv();
  vi.spyOn(console, "info").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  teardownMultiUserEnv();
});

const medications = () => asUser("alice", () => getMedications());
const metrics = () => asUser("alice", () => getMetrics());

describe("health form actions", () => {
  it("stores blank optional medication fields as null", async () => {
    await setupAdmin("alice");
    const fields = { dosage: "", frequency: "", endDate: "", notes: "" };
    expect(
      await addMedicationAction({}, form({ name: "Aspirin", startDate: "2026-01-01", ...fields })),
    ).toEqual({ ok: true });
    expect(await medications()).toMatchObject([
      { name: "Aspirin", dosage: null, frequency: null, endDate: null, notes: null },
    ]);
  });

  it("reports blank required fields and keeps the first of a repeated one", async () => {
    await setupAdmin("alice");
    const blank = await addMedicationAction({}, form({ name: "", startDate: "2026-01-01" }));
    expect(blank.error).toBe("Name is required");
    const noStart = await addMedicationAction({}, form({ name: "Aspirin", startDate: "" }));
    expect(noStart.error).toBe("Start date is required");

    const repeated = form({ name: "First", startDate: "2026-01-01" });
    repeated.append("name", "Second");
    expect(await addMedicationAction({}, repeated)).toEqual({ ok: true });
    expect((await medications()).map((m) => m.name)).toEqual(["First"]);
  });

  it("logs a dose and refuses a missing medication id", async () => {
    await setupAdmin("alice");
    await addMedicationAction({}, form({ name: "Aspirin", startDate: "2026-01-01" }));
    const [{ id }] = await medications();
    expect(await logDoseAction({}, form({ medicationId: String(id), date: "2026-02-01" }))).toEqual(
      { ok: true },
    );
    expect(await asUser("alice", () => getRecentLogsForMedication(id))).toHaveLength(1);
    const bad = await logDoseAction({}, form({ medicationId: "", date: "2026-02-01" }));
    expect(bad.error).toBe("Invalid dose log");
  });

  it("logs a dose from a plain object and refuses bad input", async () => {
    await setupAdmin("alice");
    await addMedicationAction({}, form({ name: "Aspirin", startDate: "2026-01-01" }));
    const [{ id }] = await medications();
    expect(await logDoseInstantAction({ medicationId: id, date: "2026-02-01" })).toEqual({
      ok: true,
    });
    expect(await asUser("alice", () => getRecentLogsForMedication(id))).toHaveLength(1);
    expect((await logDoseInstantAction({ medicationId: 999, date: "2026-02-01" })).error).toBe(
      "The medication no longer exists.",
    );
  });

  it("labels metrics by type and treats a blank value as none", async () => {
    await setupAdmin("alice");
    const entry = { date: "2026-02-01", value: "", note: "" };
    expect(await addMetricAction({}, form({ type: "custom", label: "", ...entry }))).toEqual({
      ok: true,
    });
    expect(
      await addMetricAction({}, form({ type: "weight", date: "2026-02-02", value: "0" })),
    ).toEqual({ ok: true });
    expect(await metrics()).toMatchObject([
      { label: "Weight", value: 0, unit: "kg" },
      { label: "Custom", value: null, unit: null, note: null },
    ]);
    const bad = await addMetricAction({}, form({ type: "weight", date: "", value: "1" }));
    expect(bad.error).toBe("Date is required");
  });

  it("refuses a space viewer", async () => {
    const admin = await setupAdmin("alice");
    await inviteAndJoin(admin, "bob");
    switchBrowser("alice");
    const space = await createSpaceAction({}, form({ name: "Household" }));
    const spaceId = space.data!.id;
    await inviteMemberAction({}, form({ spaceId, username: "bob", role: "viewer" }));
    switchBrowser("bob");
    await switchVaultAction({ kind: "space", id: spaceId });

    const state = await addMetricAction(
      {},
      form({ type: "weight", date: "2026-02-01", value: "70" }),
    );
    expect(state.error).toBe(VIEWER_READ_ONLY_MESSAGE);
    expect(await asUser("bob", () => getMetrics())).toEqual([]);
  });
});
