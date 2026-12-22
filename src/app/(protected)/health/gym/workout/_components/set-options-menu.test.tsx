import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { SetOptionsMenu } from "./set-options-menu";

afterEach(() => cleanup());

function renderMenu(over: Partial<React.ComponentProps<typeof SetOptionsMenu>> = {}) {
  const props = {
    name: "Set 1",
    kind: "working" as const,
    plateWeightKg: 100,
    weightUnit: "kg" as const,
    onPlates: vi.fn(),
    onKind: vi.fn(),
    onDelete: vi.fn(),
    ...over,
  };
  render(<SetOptionsMenu {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "Set 1 options" }));
  return props;
}

describe("SetOptionsMenu", () => {
  it("opens plates for the current weight", async () => {
    const props = renderMenu();
    fireEvent.click(await screen.findByRole("menuitem", { name: /Plates for/ }, { timeout: 4000 }));
    expect(props.onPlates).toHaveBeenCalledWith(100);
  });

  it("hides the plates item when there is no weight", async () => {
    renderMenu({ plateWeightKg: null });
    await screen.findByRole("menuitem", { name: /Delete set/ }, { timeout: 4000 });
    expect(screen.queryByRole("menuitem", { name: /Plates for/ })).toBeNull();
  });

  it("deletes the set", async () => {
    const props = renderMenu();
    fireEvent.click(await screen.findByRole("menuitem", { name: /Delete set/ }, { timeout: 4000 }));
    expect(props.onDelete).toHaveBeenCalled();
  });
});
