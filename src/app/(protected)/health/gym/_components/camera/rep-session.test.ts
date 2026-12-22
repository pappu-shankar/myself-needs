import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cameraErrorStatus,
  cancelFrame,
  createSession,
  endRecording,
  endSession,
  errorText,
  scheduleFrame,
  type ActiveRecording,
} from "./rep-session";

afterEach(() => vi.unstubAllGlobals());

describe("cameraErrorStatus", () => {
  it.each([
    ["NotAllowedError", "denied"],
    ["SecurityError", "denied"],
    ["NotFoundError", "no-camera"],
    ["OverconstrainedError", "no-camera"],
    ["NotReadableError", "busy"],
    ["SomethingElse", "camera-error"],
  ])("maps %s to %s", (name, expected) => {
    expect(cameraErrorStatus({ name })).toBe(expected);
  });

  it("falls back for values that are not errors", () => {
    expect(cameraErrorStatus(undefined)).toBe("camera-error");
    expect(cameraErrorStatus("nope")).toBe("camera-error");
  });
});

describe("errorText", () => {
  it("returns a message only for real errors that have one", () => {
    expect(errorText(new Error("boom"))).toBe("boom");
    expect(errorText(new Error(""))).toBeNull();
    expect(errorText("boom")).toBeNull();
  });
});

describe("frame scheduling", () => {
  it("uses the video frame callback when there is one and cancels it", () => {
    const session = createSession();
    const video = {
      requestVideoFrameCallback: vi.fn(() => 7),
      cancelVideoFrameCallback: vi.fn(),
    };
    session.video = video as unknown as HTMLVideoElement;
    scheduleFrame(session, () => {});
    expect(session.frame).toEqual({ kind: "video", id: 7 });
    cancelFrame(session);
    expect(video.cancelVideoFrameCallback).toHaveBeenCalledWith(7);
    expect(session.frame).toBeNull();
  });

  it("falls back to animation frames", () => {
    const raf = vi.fn(() => 3);
    const caf = vi.fn();
    vi.stubGlobal("requestAnimationFrame", raf);
    vi.stubGlobal("cancelAnimationFrame", caf);
    const session = createSession();
    scheduleFrame(session, () => {});
    expect(session.frame).toEqual({ kind: "animation", id: 3 });
    cancelFrame(session);
    expect(caf).toHaveBeenCalledWith(3);
  });
});

describe("endRecording", () => {
  function recording(state: "recording" | "inactive") {
    const stop = vi.fn();
    const active = { recorder: { state, stop }, stoppedAt: null, discard: false };
    return { active: active as unknown as ActiveRecording, stop };
  }

  it("keeps or discards a running recording as asked", () => {
    const session = createSession();
    const kept = recording("recording");
    session.recording = kept.active;
    endRecording(session, true);
    expect(kept.stop).toHaveBeenCalled();
    expect(kept.active.discard).toBe(false);
    expect(kept.active.stoppedAt).not.toBeNull();
    expect(session.recording).toBeNull();

    const dropped = recording("recording");
    session.recording = dropped.active;
    endRecording(session, false);
    expect(dropped.active.discard).toBe(true);
  });

  it("does not stop a recorder that already stopped", () => {
    const session = createSession();
    const done = recording("inactive");
    session.recording = done.active;
    endRecording(session, true);
    expect(done.stop).not.toHaveBeenCalled();
  });
});

describe("endSession", () => {
  it("supersedes in-flight work and releases the camera", () => {
    const session = createSession();
    const track = { stop: vi.fn() };
    const video = { pause: vi.fn(), srcObject: {} };
    session.stream = { getTracks: () => [track] } as unknown as MediaStream;
    session.video = video as unknown as HTMLVideoElement;
    session.countdownReps = 4;
    const before = session.token;
    endSession(session);
    expect(session.token).toBe(before + 1);
    expect(track.stop).toHaveBeenCalled();
    expect(video.pause).toHaveBeenCalled();
    expect(video.srcObject).toBeNull();
    expect(session.stream).toBeNull();
    expect(session.countdownReps).toBeNull();
    expect(session.lastVideoTime).toBe(-1);
  });
});
