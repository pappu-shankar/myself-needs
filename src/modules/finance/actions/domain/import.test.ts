// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", async () => (await import("@/test/fake-next")).nextHeaders);
vi.mock("next/navigation", async () => (await import("@/test/fake-next")).nextNavigation);
vi.mock("next/cache", async () => (await import("@/test/fake-next")).nextCache);

import { switchBrowser } from "@/test/fake-next";
import {
  asUser,
  inviteAndJoin,
  setupAdmin,
  setupMultiUserEnv,
  teardownMultiUserEnv,
  form,
} from "@/test/multi-user";
import { VIEWER_READ_ONLY_MESSAGE } from "@/modules/core/action/define-action";
import {
  createSpaceAction,
  inviteMemberAction,
  setMemberRoleAction,
  switchVaultAction,
} from "@/modules/core/spaces/actions";
import { createAccount } from "../../service/domain/accounts";
import {
  commitImportChunkAction,
  createImportBatchAction,
  getColumnMappingAction,
  saveColumnMappingAction,
} from "./import";

beforeEach(() => {
  setupMultiUserEnv();
  vi.spyOn(console, "info").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  teardownMultiUserEnv();
});

const row = {
  date: "2026-03-15",
  description: "NEFT to Savings",
  signedAmountMinor: -500_000,
  externalRef: null,
  occurrenceIndex: 0,
  categoryId: null,
};

describe("import actions", () => {
  it("commits a transfer through the action and never trusts a client row key", async () => {
    await setupAdmin("alice");
    const { a, b, batch } = await asUser("alice", async () => {
      const a = createAccount({ name: "Current", type: "checking", currency: "INR" });
      const b = createAccount({ name: "Savings", type: "savings", currency: "INR" });
      return { a: a.id, b: b.id, batch: 0 };
    });
    void batch;
    const made = await asUser("alice", () =>
      createImportBatchAction({
        accountId: a,
        fileName: "march.csv",
        fileType: "csv",
        totalRows: 1,
      }),
    );
    expect(made.ok).toBe(true);
    const importBatchId = made.ok ? made.data!.id : 0;

    // A transfer needs its other account; a plain row may not carry one.
    const missing = await asUser("alice", () =>
      commitImportChunkAction({
        importBatchId,
        accountId: a,
        candidates: [{ ...row, type: "transfer" }],
      }),
    );
    expect(missing.error).toBeTruthy();
    const stray = await asUser("alice", () =>
      commitImportChunkAction({
        importBatchId,
        accountId: a,
        candidates: [{ ...row, type: "expense", toAccountId: b }],
      }),
    );
    expect(stray.error).toBeTruthy();

    const ok = await asUser("alice", () =>
      commitImportChunkAction({
        importBatchId,
        accountId: a,
        candidates: [{ ...row, type: "transfer", toAccountId: b }],
      }),
    );
    expect(ok).toMatchObject({ ok: true, data: { committed: 1, skipped: 0 } });
    const again = await asUser("alice", () =>
      commitImportChunkAction({
        importBatchId,
        accountId: a,
        candidates: [{ ...row, type: "transfer", toAccountId: b }],
      }),
    );
    expect(again).toMatchObject({ ok: true, data: { committed: 0, skipped: 1 } });
  });

  it("remembers a column mapping by header signature", async () => {
    await setupAdmin("alice");
    const sig = "amount|date|narration";
    const mapping = JSON.stringify({ date: "Date", description: "Narration", amount: "Amount" });
    expect(
      await asUser("alice", () => getColumnMappingAction({ headerSignature: sig })),
    ).toMatchObject({
      ok: true,
      data: null,
    });
    await asUser("alice", () =>
      saveColumnMappingAction({
        headerSignature: sig,
        mapping,
        dateFormat: null,
        institutionId: null,
        label: null,
      }),
    );
    expect(
      await asUser("alice", () => getColumnMappingAction({ headerSignature: sig })),
    ).toMatchObject({
      ok: true,
      data: { mapping },
    });
  });

  it("refuses a space viewer", async () => {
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
    const result = await commitImportChunkAction({
      importBatchId: 1,
      accountId: 1,
      candidates: [{ ...row, type: "transfer", toAccountId: 2 }],
    });
    expect(result.error).toBe(VIEWER_READ_ONLY_MESSAGE);
  });
});
