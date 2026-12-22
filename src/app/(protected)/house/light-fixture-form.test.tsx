import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

const update = vi.fn();
vi.mock("@/modules/house/actions/light-fixtures", () => ({
  addLightFixtureAction: vi.fn(),
  updateLightFixtureAction: (state: unknown, data: FormData) => update(state, data),
}));

import { LightFixtureForm } from "./light-fixture-form";

const field = (label: RegExp) => screen.getByLabelText(label) as HTMLInputElement;

describe("light fixture colour", () => {
  it("shows a stored non-hex value and keeps every edit when it is refused", async () => {
    const message = "Pick a colour in #rrggbb format, or clear it";
    update.mockResolvedValue({ error: message, fieldErrors: { color: [message] } });
    render(
      <LightFixtureForm
        roomId={1}
        lightFixture={{
          id: 2,
          name: "Lamp",
          type: "wall",
          x: 0,
          z: 0,
          height: null,
          color: "warm white",
          intensity: null,
          notes: null,
        }}
      />,
    );
    expect(field(/^Color$/).value).toBe("warm white");

    fireEvent.change(field(/^Name/), { target: { value: "Reading lamp" } });
    fireEvent.change(field(/^Type$/), { target: { value: "pendant" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(field(/^Color$/).getAttribute("aria-invalid")).toBe("true"));
    expect(field(/^Name/).value).toBe("Reading lamp");
    expect(field(/^Type$/).value).toBe("pendant");
    fireEvent.click(screen.getByRole("button", { name: "#ffd6a5" }));
    expect(field(/^Color$/).value).toBe("#ffd6a5");
  });
});
