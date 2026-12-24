import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { runRecordAction } from "@/components/patterns/record-actions";
import { NoticesProvider } from "@/components/shell/notices";
import { SIGNED_OUT_MESSAGE } from "@/modules/core/action/types";
import type { ActionState } from "@/modules/core/action/types";
import { callAction, UNREACHABLE_MESSAGE } from "./call-action";
import { useRunAction } from "./use-run-action";

function Runner({
  action,
  onSuccess,
}: {
  action: () => Promise<ActionState<string> | void>;
  onSuccess?: (data: string | undefined) => void;
}) {
  const { error, run } = useRunAction();
  return (
    <>
      <button type="button" onClick={() => run(action, onSuccess)}>
        Go
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}

describe("callAction", () => {
  it("turns a dropped connection into the unreachable message", async () => {
    expect(await callAction(() => Promise.reject(new TypeError("Failed to fetch")))).toEqual({
      error: UNREACHABLE_MESSAGE,
    });
  });

  it("passes results through and treats nothing returned as ok", async () => {
    expect(await callAction(async () => ({ ok: true, data: 3 }))).toEqual({ ok: true, data: 3 });
    expect(await callAction(async () => undefined)).toEqual({ ok: true });
  });

  it("rethrows anything else (a redirect, a bug)", async () => {
    await expect(callAction(() => Promise.reject(new Error("NEXT_REDIRECT")))).rejects.toThrow(
      "NEXT_REDIRECT",
    );
  });
});

describe("useRunAction", () => {
  it("shows the unreachable message instead of throwing to the error screen", async () => {
    render(<Runner action={() => Promise.reject(new TypeError("Failed to fetch"))} />);
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    expect((await screen.findByRole("alert")).textContent).toBe(UNREACHABLE_MESSAGE);
  });

  it("shows a refusal and calls onSuccess with the data on success", async () => {
    const onSuccess = vi.fn();
    const { unmount } = render(<Runner action={async () => ({ error: "No." })} />);
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    expect((await screen.findByRole("alert")).textContent).toBe("No.");
    unmount();

    render(<Runner action={async () => ({ ok: true, data: "id-1" })} onSuccess={onSuccess} />);
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    await vi.waitFor(() => expect(onSuccess).toHaveBeenCalledWith("id-1"));
  });
});

describe("ConfirmDialog", () => {
  function renderDialog(onConfirm: () => unknown) {
    const onOpenChange = vi.fn();
    render(
      <ConfirmDialog
        open
        onOpenChange={onOpenChange}
        title="Delete it?"
        description="Gone for good."
        confirmLabel="Delete"
        onConfirm={onConfirm}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    return onOpenChange;
  }

  it("stays open with the unreachable message when the connection drops", async () => {
    const onOpenChange = renderDialog(() => Promise.reject(new TypeError("Failed to fetch")));
    expect((await screen.findByRole("alert")).textContent).toContain("Couldn't reach the app");
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it("stays open with an action's refusal", async () => {
    const onOpenChange = renderDialog(async () => ({ error: "Still in use." }));
    expect((await screen.findByRole("alert")).textContent).toContain("Still in use.");
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it("closes after a success", async () => {
    const onOpenChange = renderDialog(async () => ({ ok: true }));
    await vi.waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });
});

describe("runRecordAction", () => {
  it("throws the unreachable message, not the browser's, when the connection drops", async () => {
    await expect(
      runRecordAction(() => Promise.reject(new TypeError("Failed to fetch")), 1),
    ).rejects.toThrow(UNREACHABLE_MESSAGE);
  });
});

describe("a lost session from a button", () => {
  it("shows one sign-in notice, however many actions report it", async () => {
    render(
      <NoticesProvider>
        <Runner action={async () => ({ error: SIGNED_OUT_MESSAGE, kind: "signedOut" })} />
      </NoticesProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    const link = await screen.findByRole("link", { name: /^sign in/i });
    expect(link).toHaveAttribute("target", "_blank");
    await callAction(async () => ({ error: SIGNED_OUT_MESSAGE, kind: "signedOut" as const }));
    expect(screen.getAllByRole("link", { name: /^sign in/i })).toHaveLength(1);
  });
});
