import { describe, expect, it, vi } from "vitest";
import { RepCounter } from "@/modules/health/client/pose/rep-counter";
import { createFrameLoop, type FrameLoopDeps } from "./frame-loop";
import { createSession } from "./rep-session";

function setup(detect: () => null) {
  const session = createSession();
  const video = { readyState: 4, currentTime: 1, pause: vi.fn() } as unknown as HTMLVideoElement;
  session.video = video;
  const counter = new RepCounter({ movement: "squat" });
  const deps: FrameLoopDeps = {
    session,
    token: session.token,
    video,
    mod: { detect } as unknown as FrameLoopDeps["mod"],
    counterRef: { current: counter },
    ctx: null,
    syncSize: vi.fn(),
    clearCanvas: vi.fn(),
    onModelError: vi.fn(),
    setCountdown: vi.fn(),
    publish: vi.fn(),
  };
  return { session, video, deps };
}

describe("createFrameLoop", () => {
  it("detects a pose on a new video frame, publishes once and schedules the next", () => {
    const raf = vi.fn(() => 1);
    vi.stubGlobal("requestAnimationFrame", raf);
    const detect = vi.fn(() => null);
    const { deps } = setup(detect);
    const onFrame = createFrameLoop(deps);
    onFrame();
    expect(deps.syncSize).toHaveBeenCalled();
    expect(detect).toHaveBeenCalledTimes(1);
    expect(deps.publish).toHaveBeenCalledTimes(1);
    expect(raf).toHaveBeenCalled();
    // Same frame time: nothing new to detect, nothing new to publish.
    onFrame();
    expect(detect).toHaveBeenCalledTimes(1);
    expect(deps.publish).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });

  it("stops quietly once its session has been superseded", () => {
    const detect = vi.fn(() => null);
    const { deps, session } = setup(detect);
    const onFrame = createFrameLoop(deps);
    session.token++;
    onFrame();
    expect(detect).not.toHaveBeenCalled();
  });

  it("reports a model failure and ends the session", () => {
    const { deps, session } = setup(() => {
      throw new Error("wasm died");
    });
    const onFrame = createFrameLoop(deps);
    const before = session.token;
    onFrame();
    expect(deps.onModelError).toHaveBeenCalledWith("wasm died");
    expect(deps.clearCanvas).toHaveBeenCalled();
    expect(session.token).toBe(before + 1);
  });
});
