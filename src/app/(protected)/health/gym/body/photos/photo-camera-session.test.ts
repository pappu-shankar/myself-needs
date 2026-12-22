import { describe, expect, it, vi } from "vitest";
import { PHOTO_CAMERA_ERRORS } from "./photo-camera-errors";
import {
  cameraErrorStatus,
  cueTextFor,
  drawSkeleton,
  endSession,
  type Session,
} from "./photo-camera-session";
import type { PoseCheck } from "./photo-helpers";

describe("cameraErrorStatus", () => {
  it.each([
    ["NotAllowedError", "denied"],
    ["PermissionDeniedError", "denied"],
    ["NotFoundError", "no-camera"],
    ["DevicesNotFoundError", "no-camera"],
    ["NotReadableError", "busy"],
    ["TrackStartError", "busy"],
    ["AbortError", "camera-error"],
  ])("maps %s to %s", (name, expected) => {
    expect(cameraErrorStatus({ name })).toBe(expected);
  });

  it("falls back for values that are not errors", () => {
    expect(cameraErrorStatus(null)).toBe("camera-error");
  });
});

describe("PHOTO_CAMERA_ERRORS", () => {
  it("words every failure state the camera can end in", () => {
    for (const status of ["denied", "no-camera", "busy", "insecure", "camera-error"] as const) {
      expect(PHOTO_CAMERA_ERRORS[status]?.title).toBeTruthy();
    }
    expect(PHOTO_CAMERA_ERRORS.running).toBeUndefined();
  });
});

describe("cueTextFor", () => {
  const ready: PoseCheck = { ready: true, cues: [] };
  const notReady: PoseCheck = { ready: false, cues: ["Step back"] };

  it("explains the states that precede a pose check", () => {
    expect(cueTextFor("starting-camera", null)).toMatch(/Waiting for the camera/);
    expect(cueTextFor("loading-model", null)).toMatch(/Loading the pose guide/);
    expect(cueTextFor("no-model", null)).toMatch(/still take the photo/);
    expect(cueTextFor("capturing", ready)).toBe("Taking photo…");
  });

  it("passes on the pose check while running", () => {
    expect(cueTextFor("running", ready)).toBe("Looking good — hold still.");
    expect(cueTextFor("running", notReady)).toBe("Step back");
    expect(cueTextFor("running", null)).toBe("");
  });
});

describe("endSession", () => {
  it("cancels the loop and timer and releases the camera", () => {
    const cancel = vi.fn();
    vi.stubGlobal("cancelAnimationFrame", cancel);
    const clear = vi.spyOn(window, "clearInterval");
    const track = { stop: vi.fn() };
    const session = {
      token: 1,
      stream: { getTracks: () => [track] },
      frame: 9,
      mod: null,
      colors: null,
      lastPose: [],
      lastCueKey: "",
      timer: 4,
    } as unknown as Session;
    const video = { pause: vi.fn(), srcObject: {} } as unknown as HTMLVideoElement;
    endSession(session, video);
    expect(session.token).toBe(2);
    expect(cancel).toHaveBeenCalledWith(9);
    expect(clear).toHaveBeenCalledWith(4);
    expect(track.stop).toHaveBeenCalled();
    expect(session.stream).toBeNull();
    expect(session.lastPose).toBeNull();
    expect(video.pause).toHaveBeenCalled();
    expect(video.srcObject).toBeNull();
    vi.unstubAllGlobals();
    clear.mockRestore();
  });
});

describe("drawSkeleton", () => {
  it("strokes the bones between visible landmarks and the head, then resets the dash", () => {
    const ctx = {
      canvas: { width: 100, height: 200 },
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      arc: vi.fn(),
      stroke: vi.fn(),
      setLineDash: vi.fn(),
    } as unknown as CanvasRenderingContext2D;
    const pose = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 1 }));
    drawSkeleton(ctx, pose, "red", 2, [4, 2]);
    expect(ctx.moveTo).toHaveBeenCalled();
    expect(ctx.arc).toHaveBeenCalled();
    expect(ctx.setLineDash).toHaveBeenLastCalledWith([]);
  });

  it("skips bones whose landmarks are not visible", () => {
    const ctx = {
      canvas: { width: 100, height: 100 },
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      arc: vi.fn(),
      stroke: vi.fn(),
      setLineDash: vi.fn(),
    } as unknown as CanvasRenderingContext2D;
    const pose = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, visibility: 0.1 }));
    drawSkeleton(ctx, pose, "red", 2, []);
    expect(ctx.moveTo).not.toHaveBeenCalled();
    expect(ctx.arc).not.toHaveBeenCalled();
  });
});
