import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { expectNoAxeViolations } from "@/test/a11y";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CursorPagination } from "@/components/ui/pagination";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { RecordActions } from "./record-actions";
import { NoMatches, NoRecords } from "./list-empty";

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

  it("bottom sheet is a named dialog with a close button", async () => {
    render(
      <Sheet open>
        <SheetContent side="bottom" title="Quick add" description="Log something fast.">
          Body
        </SheetContent>
      </Sheet>,
    );
    const dialog = await screen.findByRole("dialog", { name: "Quick add" });
    expect(dialog.getAttribute("aria-describedby")).toBeTruthy();
    expectNoAxeViolations(await axe(dialog, inPortal));
  });

  it("dialog is named and described, with a close button", async () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add account</DialogTitle>
            <DialogDescription>Bank accounts, cards and loans.</DialogDescription>
          </DialogHeader>
          <DialogFooter showCloseButton>
            <Button>Add account</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );
    const dialog = await screen.findByRole("dialog", { name: "Add account" });
    expect(dialog.getAttribute("aria-describedby")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Close" })).toHaveLength(2);
    expectNoAxeViolations(await axe(dialog, inPortal));
  });

  it("dropdown menu items, checkbox and radio rows have no violations", async () => {
    render(
      <DropdownMenu open>
        <DropdownMenuTrigger render={<Button>Options</Button>} />
        <DropdownMenuContent>
          <DropdownMenuItem>Edit</DropdownMenuItem>
          <DropdownMenuItem variant="destructive">Delete</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem checked>Show archived</DropdownMenuCheckboxItem>
          <DropdownMenuRadioGroup value="name">
            <DropdownMenuLabel>Sort by</DropdownMenuLabel>
            <DropdownMenuRadioItem value="name">Name</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="date">Date</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    const menu = await screen.findByRole("menu");
    expect(screen.getByRole("menuitemcheckbox", { name: "Show archived" })).toBeTruthy();
    expect(screen.getByRole("menuitemradio", { name: "Name" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    expectNoAxeViolations(await axe(menu, inPortal));
  });

  it("empty states name the situation and offer the next step", async () => {
    const { container } = render(
      <main>
        <NoRecords
          title="No accounts yet"
          description="Add your first account to get started."
          action={<Button>Add account</Button>}
        />
        <NoMatches clearHref="/finance/categories" />
      </main>,
    );
    expect(screen.getByText("No accounts yet")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Clear search and filter" })).toBeTruthy();
    expectNoAxeViolations(await axe(container));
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
        />
      </main>,
    );
    expect(screen.getByRole("button", { name: "Actions for Rent" })).toBeTruthy();
    expectNoAxeViolations(await axe(container));
  });
});
