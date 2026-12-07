import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { expectNoAxeViolations } from "@/test/a11y";
import { Alert, FormNotice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Choice, ChoiceGroup } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/native-select";
import { StatTile } from "@/components/ui/stat-tile";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ListPage, SettingsPage } from "./page-templates";
import { ListToolbar } from "./list-toolbar";
import { NoMatches } from "./list-empty";
import { ListSkeleton } from "./skeletons";
import { SaveBar } from "./save-bar";

const spec = { statuses: ["active", "archived"], sorts: ["name", "newest"] } as const;

describe("base controls", () => {
  it("have no accessibility violations", async () => {
    const { container } = render(
      <main>
        <SettingsPage title="Controls">
          <FormField label="Kind" htmlFor="kind" required>
            <NativeSelect>
              <option>One</option>
            </NativeSelect>
          </FormField>
          <FormField label="Notes" htmlFor="notes" hint="Optional">
            <Textarea />
          </FormField>
          <ChoiceGroup legend="Options">
            <Choice label="Remember" description="On this device" />
          </ChoiceGroup>
          <Switch aria-label="Reminders" />
          <StatTile label="Total" value="12" />
          <Alert variant="success">Saved.</Alert>
          <FormNotice error="Name is required" />
          <Button loading>Saving</Button>
        </SettingsPage>
      </main>,
    );
    expectNoAxeViolations(await axe(container));
    expect(screen.getByRole("combobox", { name: /Kind/ })).toHaveAttribute("aria-required", "true");
    expect(screen.getByRole("button", { name: "Saving" })).toHaveAttribute("aria-busy", "true");
  });
});

describe("list pattern", () => {
  it("keeps filters in links and a GET form, with no violations", async () => {
    const { container } = render(
      <main>
        <ListPage title="Records">
          <ListToolbar
            path="/records"
            spec={spec}
            state={{ query: "rent", status: "active", sort: "name" }}
            statusLabels={{ active: "Active", archived: "Archived" }}
            sortLabels={{ name: "Name", newest: "Newest" }}
            searchLabel="Search records"
          />
          <NoMatches clearHref="/records" />
        </ListPage>
      </main>,
    );
    expect(screen.getByRole("link", { name: "Archived" })).toHaveAttribute(
      "href",
      "/records?q=rent&status=archived",
    );
    expect(screen.getByRole("searchbox", { name: "Search records" })).toHaveValue("rent");
    expectNoAxeViolations(await axe(container));
  });

  it("announces loading", async () => {
    const { container } = render(<ListSkeleton />);
    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
    expectNoAxeViolations(await axe(container));
  });
});

describe("save bar", () => {
  it("shows only with unsaved changes and offers to discard", () => {
    const discard = vi.fn();
    const { rerender } = render(<SaveBar dirty={false} onDiscard={discard} />);
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
    rerender(<SaveBar dirty onDiscard={discard} />);
    fireEvent.click(screen.getByRole("button", { name: "Discard" }));
    expect(discard).toHaveBeenCalled();
  });
});
