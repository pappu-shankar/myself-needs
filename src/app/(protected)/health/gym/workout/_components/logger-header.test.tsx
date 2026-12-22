import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LoggerHeader } from "./logger-header";

afterEach(() => cleanup());

function renderHeader(over: Partial<React.ComponentProps<typeof LoggerHeader>> = {}) {
  const props = {
    name: "Push day",
    startedAt: new Date().toISOString(),
    done: 3,
    total: 9,
    saving: false,
    onFinish: vi.fn(),
    onDiscard: vi.fn(),
    ...over,
  };
  render(<LoggerHeader {...props} />);
  return props;
}

describe("LoggerHeader", () => {
  it("names the workout and counts sets", () => {
    renderHeader();
    expect(screen.getByRole("heading", { name: "Push day" })).toBeInTheDocument();
    expect(screen.getByText("3 / 9 sets")).toBeInTheDocument();
    expect(screen.queryByText(/Saving/)).toBeNull();
  });

  it("shows when a save is in flight", () => {
    renderHeader({ saving: true });
    expect(screen.getByText(/Saving…/)).toBeInTheDocument();
  });

  it("finishes and discards", async () => {
    const props = renderHeader();
    fireEvent.click(screen.getByRole("button", { name: "Finish" }));
    expect(props.onFinish).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Workout options" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: /Discard workout/ }));
    expect(props.onDiscard).toHaveBeenCalled();
  });
});
