import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { useRepCounter } from "./use-rep-counter";

vi.mock("@/modules/health/client/pose/landmarker", () => ({
  loadLandmarker: vi.fn(() => Promise.resolve({})),
  detect: vi.fn(() => null),
  closeLandmarker: vi.fn(() => Promise.resolve()),
}));

afterEach(() => cleanup());

describe("useRepCounter", () => {
  it("starts idle with no reps and cannot start without a camera", () => {
    const { result } = renderHook(() => useRepCounter({}));
    expect(result.current.movement).toBe("squat");
    expect(result.current.snapshot.reps).toBe(0);
    expect(result.current.running).toBe(false);
    expect(result.current.canStart).toBe(false);
    expect(result.current.countdown).toBeNull();
    expect(result.current.announcement).toBe("");
  });

  it("changes movement and exposes that movement's configuration", () => {
    const { result } = renderHook(() => useRepCounter({ defaultMovement: "pushup" }));
    expect(result.current.movement).toBe("pushup");
    const before = result.current.config;
    act(() => result.current.changeMovement("squat"));
    expect(result.current.movement).toBe("squat");
    expect(result.current.config).not.toBe(before);
  });

  it("reflects the initial voice and auto-log options and toggles them", () => {
    const { result } = renderHook(() =>
      useRepCounter({ voiceCoach: true, autoFinish: true, onFinish: vi.fn() }),
    );
    expect(result.current.voiceOn).toBe(true);
    expect(result.current.autoFinishOn).toBe(true);
    act(() => result.current.changeAutoFinish(false));
    expect(result.current.autoFinishOn).toBe(false);
  });

  it("tracks the target for the progress readout", () => {
    const { result } = renderHook(() => useRepCounter({ targetReps: 8 }));
    expect(result.current.targetPct).toBe(0);
    expect(result.current.targetReached).toBe(false);
  });
});
