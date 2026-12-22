import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { axe } from "vitest-axe";
import { expectNoAxeViolations } from "@/test/a11y";
import { NoticesProvider, useNotify, type Notice } from "./notices";

function Trigger({ notice }: { notice: Notice }) {
  const notify = useNotify();
  return (
    <button type="button" onClick={() => notify(notice)}>
      go
    </button>
  );
}

describe("notices", () => {
  it("announces errors at once and everything else politely", async () => {
    render(
      <NoticesProvider>
        <Trigger notice={{ message: "Saved." }} />
        <Trigger notice={{ message: "Failed.", tone: "error" }} />
      </NoticesProvider>,
    );
    const [ok, bad] = screen.getAllByRole("button", { name: "go" });
    fireEvent.click(ok);
    fireEvent.click(bad);
    expect(screen.getByRole("status").textContent).toContain("Saved.");
    expect(screen.getByRole("alert").textContent).toContain("Failed.");
  });

  it("runs the undo, then goes away", async () => {
    const undo = vi.fn(async () => {});
    render(
      <NoticesProvider>
        <Trigger notice={{ message: "Archived Rent.", undo }} />
      </NoticesProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "go" }));
    await act(async () => {
      fireEvent.click(await screen.findByRole("button", { name: "Undo" }));
    });
    expect(undo).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByText("Archived Rent.")).toBeNull());
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <NoticesProvider>
        <main>
          <Trigger notice={{ message: "Archived.", undo: async () => {} }} />
        </main>
      </NoticesProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "go" }));
    await screen.findByRole("button", { name: "Undo" });
    expectNoAxeViolations(await axe(container));
  });
});
