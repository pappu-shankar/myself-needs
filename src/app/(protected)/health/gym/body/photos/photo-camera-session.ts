import type * as Landmarker from "@/modules/health/client/pose/landmarker";
import type { Pose } from "@/modules/health/client/pose/geometry";
import type { OverlayColors } from "@/modules/health/client/pose/overlay";
import { OUTLINE_BONES, type PoseCheck } from "./photo-helpers";

/*
 * The camera session behind progress-photo capture: its state shape, shutting
 * it down, the skeleton drawing and the status/cue wording.
 */

export type LandmarkerModule = typeof Landmarker;
export type Facing = "user" | "environment";

export type Status =
  | "starting-camera"
  | "loading-model"
  | "running"
  | "no-model"
  | "capturing"
  | "denied"
  | "no-camera"
  | "busy"
  | "insecure"
  | "camera-error";

export type Support = "unknown" | "ok" | "insecure" | "no-camera";

export function readSupport(): Support {
  if (window.isSecureContext === false) return "insecure";
  if (!navigator.mediaDevices?.getUserMedia) return "no-camera";
  return "ok";
}
export const serverSupport = (): Support => "unknown";
export const subscribeNothing = () => () => {};

export function cameraErrorStatus(error: unknown): Status {
  const name = error && typeof error === "object" && "name" in error ? String(error.name) : "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError")
    return "denied";
  if (
    name === "NotFoundError" ||
    name === "DevicesNotFoundError" ||
    name === "OverconstrainedError"
  )
    return "no-camera";
  if (name === "NotReadableError" || name === "TrackStartError") return "busy";
  return "camera-error";
}

export interface Session {
  token: number;
  stream: MediaStream | null;
  frame: number | null;
  mod: LandmarkerModule | null;
  colors: OverlayColors | null;
  lastPose: Pose | null;
  lastCueKey: string;
  timer: number | null;
}

export function endSession(session: Session, video: HTMLVideoElement | null): void {
  session.token++;
  if (session.frame !== null) cancelAnimationFrame(session.frame);
  session.frame = null;
  if (session.timer !== null) window.clearInterval(session.timer);
  session.timer = null;
  session.stream?.getTracks().forEach((track) => track.stop());
  session.stream = null;
  session.lastPose = null;
  if (video) {
    video.pause();
    video.srcObject = null;
  }
}

export function drawSkeleton(
  ctx: CanvasRenderingContext2D,
  pose: Pose,
  color: string,
  lineWidth: number,
  dash: number[],
): void {
  const { width, height } = ctx.canvas;
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.setLineDash(dash);
  ctx.beginPath();
  for (const [a, b] of OUTLINE_BONES) {
    const p = pose[a];
    const q = pose[b];
    if ((p.visibility ?? 1) < 0.3 || (q.visibility ?? 1) < 0.3) continue;
    ctx.moveTo(p.x * width, p.y * height);
    ctx.lineTo(q.x * width, q.y * height);
  }
  ctx.stroke();
  const head = pose[0];
  if ((head.visibility ?? 1) >= 0.3) {
    ctx.beginPath();
    ctx.arc(head.x * width, head.y * height, Math.max(width, height) * 0.03, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

/** The one-line hint over the preview for each camera state ("" when there is none). */
export function cueTextFor(status: Status, check: PoseCheck | null): string {
  if (status === "starting-camera") return "Waiting for the camera — allow access if asked.";
  if (status === "loading-model") return "Loading the pose guide…";
  if (status === "no-model")
    return "Pose guide unavailable (model files missing) — you can still take the photo.";
  if (status === "capturing") return "Taking photo…";
  if (check) return check.ready ? "Looking good — hold still." : check.cues[0];
  return "";
}
