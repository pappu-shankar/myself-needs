import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { expectNoAxeViolations } from "@/test/a11y";
import {
  NotesField,
  NumberField,
  PositionFields,
  RecordForm,
  RecordFormFooter,
} from "./record-form";

describe("house record form pieces", () => {
  it("keep each field's id, name, default and hint", async () => {
    const { container } = render(
      <main>
        <RecordForm action={() => {}} id={7} parent={{ name: "roomId", value: 3 }}>
          <NumberField
            label="Level"
            id="floorLevel"
            name="level"
            defaultValue={0}
            integer
            required
          />
          <NumberField
            label="Height (m)"
            id="h"
            name="height"
            defaultValue={null}
            hint="Optional"
          />
          <PositionFields idPrefix="thing" x={1.5} hint="From the room's origin corner" />
          <NotesField id="thingNotes" defaultValue={null} />
          <RecordFormFooter editing={false} addLabel="Add thing" isPending={false} />
        </RecordForm>
      </main>,
    );

    const level = screen.getByLabelText("Level") as HTMLInputElement;
    expect(level.name).toBe("level");
    expect(level.required).toBe(true);
    expect(level.getAttribute("step")).toBeNull();
    const height = screen.getByLabelText("Height (m)") as HTMLInputElement;
    expect(height.value).toBe("");
    expect(height.getAttribute("step")).toBe("any");
    expect((screen.getByLabelText("Position X (m)") as HTMLInputElement).value).toBe("1.5");
    expect((screen.getByLabelText("Position Z (m)") as HTMLInputElement).value).toBe("0");
    expect(screen.getByLabelText("Position Z (m)").id).toBe("thingZ");
    expect(screen.getByLabelText("Notes").getAttribute("name")).toBe("notes");
    expect(container.querySelector('input[name="id"]')?.getAttribute("value")).toBe("7");
    expect(container.querySelector('input[name="roomId"]')?.getAttribute("value")).toBe("3");
    expect(screen.getByRole("button", { name: "Add thing" })).toBeTruthy();
    expectNoAxeViolations(await axe(container));
  });

  it("says Save changes when editing and Saving… while pending", () => {
    const { rerender } = render(
      <RecordFormFooter editing addLabel="Add thing" isPending={false} error="Width is required" />,
    );
    expect(screen.getByRole("button", { name: "Save changes" })).toBeTruthy();
    expect(screen.getByText("Width is required")).toBeTruthy();
    rerender(<RecordFormFooter editing addLabel="Add thing" isPending />);
    expect((screen.getByRole("button", { name: "Saving…" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });
});
