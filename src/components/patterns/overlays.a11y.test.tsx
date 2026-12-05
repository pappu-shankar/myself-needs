import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { expectNoAxeViolations } from "@/test/a11y";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CursorPagination } from "@/components/ui/pagination";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { RecordActions } from "./record-actions";

// Popups are portaled to <body>, outside the page landmarks by design.
const inPortal = { rules: { region: { enabled: false } } };

describe("overlays and small controls", () => {
  it("sheet is a named dialog with a close button", async () => {
    render(
      <Sheet open>
        <SheetContent title="Details">Body</SheetContent>
      </Sheet>,
    );
    const dialog = await screen.findByRole("dialog", { name: "Details" });
    expect(screen.getByRole("button", { name: "Close" })).toBeTruthy();
    expectNoAxeViolations(await axe(dialog, inPortal));
  });

  it("popover opens from its trigger", async () => {
    render(
      <Popover>
        <PopoverTrigger render={<Button>Filters</Button>} />
        <PopoverContent>
          <PopoverTitle>Filters</PopoverTitle>
        </PopoverContent>
      </Popover>,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Filters" }));
    });
    expectNoAxeViolations(await axe(await screen.findByRole("dialog"), inPortal));
  });

  it("a destructive confirmation starts on Cancel", async () => {
    const confirm = vi.fn();
    render(
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        title="Delete record"
        description="This cannot be undone."
        confirmLabel="Delete"
        onConfirm={confirm}
      />,
    );
    const dialog = await screen.findByRole("alertdialog", { name: "Delete record" });
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Cancel" })),
    );
    expect(confirm).not.toHaveBeenCalled();
    expectNoAxeViolations(await axe(dialog, inPortal));
  });

  it("segmented control, pagination, theme toggle and row actions have no violations", async () => {
    const noop = async () => ({});
    const { container } = render(
      <main>
        <SegmentedControl
          label="Range"
          value="a"
          options={[{ value: "a", label: "A", href: "#a" }]}
        />
        <CursorPagination olderHref="#older" />
        <ThemeToggle />
        <RecordActions
          id={1}
          name="Rent"
          noun="category"
          archived={false}
          archiveAction={noop}
          unarchiveAction={noop}
          deleteAction={noop}
          archiveHint="Archive?"
        />
      </main>,
    );
    expect(screen.getByRole("button", { name: "Actions for Rent" })).toBeTruthy();
    expectNoAxeViolations(await axe(container));
  });
});
