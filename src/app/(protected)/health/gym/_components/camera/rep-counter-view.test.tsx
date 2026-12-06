import { describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach } from "vitest";
import { RepCounter } from "@/modules/health/client/pose/rep-counter";
import { CountdownBanner, CounterControls, CounterToggles, RepStats } from "./rep-counter-view";

afterEach(() => cleanup());

describe("CountdownBanner", () => {
  it("announces the rep count and lets you cancel", () => {
    const onCancel = vi.fn();
    render(<CountdownBanner reps={1} remaining={2} onCancel={onCancel} />);
    expect(screen.getByRole("status")).toHaveTextContent("Logging 1 rep…");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalled();
  });
});

describe("CounterControls", () => {
  const base = {
    selectId: "m",
    hintId: "h",
    movement: "squat" as const,
    onMovement: vi.fn(),
    canStart: true,
    startLabel: "Start camera",
    reps: 0,
    onStart: vi.fn(),
    onStop: vi.fn(),
    onReset: vi.fn(),
  };

  it("offers Start when stopped and Stop when running", () => {
    const { rerender } = render(<CounterControls {...base} running={false} />);
    expect(screen.getByRole("button", { name: "Start camera" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Reset" })).toBeDisabled();
    rerender(<CounterControls {...base} running />);
    expect(screen.getByRole("button", { name: "Stop" })).toBeInTheDocument();
  });

  it("shows the hand-off button only when something waits for the count", () => {
    const onFinish = vi.fn();
    const { rerender } = render(<CounterControls {...base} running={false} reps={3} />);
    expect(screen.queryByRole("button", { name: /Use/ })).toBeNull();
    rerender(<CounterControls {...base} running={false} reps={3} onFinish={onFinish} />);
    fireEvent.click(screen.getByRole("button", { name: "Use 3 reps" }));
    expect(onFinish).toHaveBeenCalled();
  });
});

describe("CounterToggles", () => {
  it("disables voice where speech is unsupported and hides auto-log without a target", () => {
    render(
      <CounterToggles
        voiceChecked={false}
        speechSupported={false}
        onVoice={vi.fn()}
        onAutoLog={vi.fn()}
        showReplay={false}
        onReplay={vi.fn()}
      />,
    );
    expect(screen.getByRole("checkbox", { name: /Voice/ })).toBeDisabled();
    expect(screen.queryByRole("checkbox", { name: /Auto-log/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Replay set" })).toBeNull();
  });
});

describe("RepStats", () => {
  it("shows the count against a target", () => {
    const snapshot = { ...new RepCounter({ movement: "squat" }).snapshot(), reps: 4 };
    render(
      <RepStats
        snapshot={snapshot}
        running={false}
        compact={false}
        targetReps={8}
        targetPct={50}
        targetReached={false}
      />,
    );
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.getByText("/ 8")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Reps toward target" })).toHaveAttribute(
      "aria-valuenow",
      "4",
    );
    expect(screen.getByText("Not tracking")).toBeInTheDocument();
  });
});
