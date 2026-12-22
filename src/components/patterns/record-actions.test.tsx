import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NoticesProvider } from "@/components/shell/notices";
import type { ActionState } from "@/modules/core/action/types";
import { RecordActions } from "./record-actions";

const ok = async (
  _previous?: ActionState<void>,
  _formData?: FormData,
): Promise<ActionState<void>> => ({ ok: true });

function setup(props: Partial<React.ComponentProps<typeof RecordActions>> = {}) {
  const archive = vi.fn(ok);
  const unarchive = vi.fn(ok);
  render(
    <NoticesProvider>
      <RecordActions
        id={7}
        name="Rent"
        noun="category"
        archiveAction={archive}
        unarchiveAction={unarchive}
        deleteAction={ok}
        {...props}
      />
    </NoticesProvider>,
  );
  return { archive, unarchive };
}

function openMenu() {
  const trigger = screen.getByRole("button", { name: "Actions for Rent" });
  fireEvent.pointerDown(trigger, { button: 0, pointerType: "mouse" });
  fireEvent.mouseDown(trigger, { button: 0 });
  fireEvent.click(trigger);
}

async function choose(item: string) {
  openMenu();
  fireEvent.click(await screen.findByRole("menuitem", { name: item }));
}

const click = (el: HTMLElement) => fireEvent.click(el);

describe("RecordActions archive and undo", () => {
  it("archives at once and offers Undo, which unarchives", async () => {
    const { archive, unarchive } = setup();
    await choose("Archive");
    await waitFor(() => expect(archive).toHaveBeenCalledTimes(1));
    expect(archive.mock.calls[0][1]?.get("id")).toBe("7");
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect((await screen.findByRole("status")).textContent).toContain("Archived Rent");
    await act(async () => {
      click(screen.getByRole("button", { name: "Undo" }));
    });
    expect(unarchive).toHaveBeenCalledTimes(1);
    expect(unarchive.mock.calls[0][1]?.get("id")).toBe("7");
  });

  it("shows the error when archiving fails, with no Undo", async () => {
    setup({ archiveAction: async () => ({ ok: false, error: "In use." }) });
    await choose("Archive");
    expect((await screen.findByRole("alert")).textContent).toContain("In use.");
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  it("shows the error when the undo fails", async () => {
    const { unarchive } = setup();
    unarchive.mockResolvedValueOnce({ ok: false, error: "Changed meanwhile." });
    await choose("Archive");
    const undo = await screen.findByRole("button", { name: "Undo" });
    await act(async () => {
      click(undo);
    });
    expect((await screen.findByRole("alert")).textContent).toContain("Changed meanwhile.");
  });

  it("unarchives without confirmation", async () => {
    const { unarchive } = setup({ archived: true });
    await choose("Unarchive");
    await waitFor(() => expect(unarchive).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("still confirms delete", async () => {
    setup();
    await choose("Delete");
    expect(await screen.findByRole("alertdialog")).toBeTruthy();
  });

  it("omits what the record cannot do", async () => {
    setup({ archiveAction: undefined, unarchiveAction: undefined });
    openMenu();
    expect(screen.queryByRole("menuitem", { name: "Archive" })).toBeNull();
    expect(await screen.findByRole("menuitem", { name: "Delete" })).toBeTruthy();
  });
});
