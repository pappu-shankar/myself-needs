import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { AddRecordDialog } from "./add-record-dialog";
import { QuickAddButton, QuickAddContext, type QuickAddKind } from "./quick-add-coverage";

const open = vi.fn();

function trigger(kind: QuickAddKind | undefined, tabs: string[] | null) {
  render(
    <QuickAddContext.Provider value={tabs && { tabs, open }}>
      <AddRecordDialog label="Add thing" title="Add thing" quickAddKind={kind}>
        {() => null}
      </AddRecordDialog>
    </QuickAddContext.Provider>,
  );
  return screen.getByRole("button", { name: "Add thing" });
}

describe("page Add buttons on phones", () => {
  it("leaves a covered record to Quick add", () => {
    expect(trigger("transaction", ["expense", "goal"]).className).toContain("max-md:hidden");
  });

  it.each([
    { why: "the record is not covered", kind: undefined, tabs: ["expense", "goal"] },
    { why: "there is no Quick add (viewer)", kind: "transaction" as const, tabs: null },
    { why: "the space lacks the module", kind: "transaction" as const, tabs: ["metric"] },
  ])("keeps the button when $why", ({ kind, tabs }) => {
    expect(trigger(kind, tabs).className).not.toContain("max-md:hidden");
  });

  it("offers Quick add from an empty state", () => {
    render(
      <QuickAddContext.Provider value={{ tabs: ["expense"], open }}>
        <QuickAddButton kind="transaction" />
      </QuickAddContext.Provider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Use Quick add" }));
    expect(open).toHaveBeenCalledWith("expense");
  });
});
