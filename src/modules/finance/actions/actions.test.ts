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
  setMemberRoleAction,
  switchVaultAction,
} from "@/modules/core/spaces/actions";
import { getAccounts } from "../service/domain/accounts";
import { getFinanceSettings } from "../service/config/allocation";
import { getInsightsSettingsView } from "../service/config/insights-settings";
import { getInsurancePolicies } from "../service/domain/insurance";
import { listAllocationTargets } from "../db/queries/config/allocation-targets";
import { addAccountAction } from "./domain/accounts";
import { addCategoryAction } from "./domain/categories";
import { addInsurancePolicyAction } from "./domain/insurance";
import {
  dismissGettingStartedAction,
  setAllocationTargetAction,
  setDateOfBirthAction,
} from "./config/allocation";
import { updateInsightsSettingsAction } from "./config/insights";

beforeEach(() => {
  setupMultiUserEnv();
  vi.spyOn(console, "info").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  teardownMultiUserEnv();
});

const account = (extra: Record<string, string> = {}) =>
  form({ name: "Lent to Sam", type: "receivable", openingBalance: "", ...extra });

describe("blank and checkbox fields", () => {
  it("reads a blank opening balance as zero and an unticked box as excluded", async () => {
    await setupAdmin("alice");
    expect(await addAccountAction({}, account())).toEqual({ ok: true });
    expect(
      await addAccountAction({}, account({ name: "Counted", includeInNetWorth: "on" })),
    ).toEqual({ ok: true });
    const rows = await asUser("alice", () => getAccounts());
    expect(rows.map((a) => [a.name, a.openingBalanceMinor, a.excludeFromNetWorth])).toEqual([
      ["Counted", 0, false],
      ["Lent to Sam", 0, true],
    ]);
  });

  it("refuses an amount with more decimals than the account's currency", async () => {
    await setupAdmin("alice");
    expect(await addAccountAction({}, account({ openingBalance: "10.005" }))).toMatchObject({
      error: "INR amounts use at most 2 decimal places.",
    });
    expect(await asUser("alice", () => getAccounts())).toEqual([]);
  });

  it("keeps the required-field messages", async () => {
    await setupAdmin("alice");
    expect((await addAccountAction({}, account({ name: "" }))).error).toBe("Name is required");
    expect((await addCategoryAction({}, form({ name: "", type: "expense" }))).error).toBe(
      "Name is required",
    );
    const policy = {
      type: "term",
      provider: "LIC",
      name: "Term",
      premiumAmount: "",
      premiumFrequency: "yearly",
      startDate: "2024-01-01",
    };
    expect((await addInsurancePolicyAction({}, form(policy))).error).toBe(
      "Premium amount must be greater than 0",
    );
    expect(
      await addInsurancePolicyAction(
        {},
        form({ ...policy, premiumAmount: "10", sumAssured: "", is80cEligible: "on" }),
      ),
    ).toEqual({ ok: true });
    const [saved] = await asUser("alice", () => getInsurancePolicies());
    expect(saved).toMatchObject({
      sumAssuredMinor: null,
      renewalDate: null,
      is80cEligible: true,
      is80dEligible: false,
    });
  });

  it("clears a blank date of birth and reads blank numbers as zero", async () => {
    await setupAdmin("alice");
    await setDateOfBirthAction({}, form({ dateOfBirth: "1990-05-01" }));
    await setDateOfBirthAction({}, form({ dateOfBirth: "" }));
    expect(await asUser("alice", () => getFinanceSettings()?.dateOfBirth)).toBeNull();

    expect(
      await setAllocationTargetAction({}, form({ assetClass: "gold", targetPercentage: "" })),
    ).toEqual({ ok: true });
    expect(await asUser("alice", () => listAllocationTargets())).toMatchObject([
      { assetClass: "gold", targetPercentage: 0 },
    ]);

    const thresholds = {
      creditUtilizationThresholdPercent: "40",
      idleCashMonthsMultiple: "",
      staleValuationDays: "30",
      recurringPileupThreshold: "2",
      budgetHeadroomPercent: "10",
      ltcgApproachingPercent: "80",
      goalDriftPercent: "10",
      concentrationPercent: "50",
      staleFxRateDays: "7",
    };
    expect(await updateInsightsSettingsAction({}, form(thresholds))).toEqual({ ok: true });
    expect(await asUser("alice", () => getInsightsSettingsView())).toMatchObject({
      creditUtilizationThresholdPercent: 40,
      idleCashMonthsMultiple: 0,
    });
    expect(
      (
        await updateInsightsSettingsAction(
          {},
          form({ ...thresholds, recurringPileupThreshold: "" }),
        )
      ).error,
    ).toBeDefined();
  });
});

describe("space viewers", () => {
  it("are refused writes, including the checklist's skip", async () => {
    const admin = await setupAdmin("alice");
    const { account: bob } = await inviteAndJoin(admin, "bob");
    switchBrowser("alice");
    const space = await createSpaceAction({}, form({ name: "Home", modules: "finance" }));
    const spaceId = space.ok ? space.data!.id : "";
    await inviteMemberAction({}, form({ spaceId, username: "bob", role: "editor" }));
    await setMemberRoleAction({}, form({ spaceId, userId: bob.id, role: "viewer" }));
    switchBrowser("bob");
    await switchVaultAction({ kind: "space", id: spaceId });

    switchBrowser("bob");
    expect((await addAccountAction({}, account())).error).toBe(VIEWER_READ_ONLY_MESSAGE);
    expect((await dismissGettingStartedAction({}, form({}))).error).toBe(VIEWER_READ_ONLY_MESSAGE);
    expect(await asUser("bob", () => getAccounts())).toEqual([]);
    expect(await asUser("bob", () => getFinanceSettings()?.gettingStartedDismissed ?? false)).toBe(
      false,
    );
  });
});
