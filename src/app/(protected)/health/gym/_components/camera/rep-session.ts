import type * as Landmarker from "@/modules/health/client/pose/landmarker";
import type { CameraMovement } from "@/modules/health/contracts";
import type { MovementConfig } from "@/modules/health/client/pose/movements";
import type { OverlayColors } from "@/modules/health/client/pose/overlay";
import {
  PoseTimeline,
  keyJoints,
  pickRecordingMimeType,
} from "@/modules/health/client/pose/replay";
import type { VoiceCoach } from "@/modules/health/client/pose/voice";

/*
 * The camera session behind the rep counter: everything the frame loop
 * mutates, kept out of React state, plus the browser plumbing around it
 * (frame scheduling, recording, shutting the camera down).
 */

/** Seconds of the "Logging N reps…" countdown before auto-log hands off. */
export const AUTO_FINISH_COUNTDOWN_S = 3;

export type LandmarkerModule = typeof Landmarker;

export type Status =
  | "idle"
  | "starting-camera"
  | "loading-model"
  | "running"
  | "denied"
  | "no-camera"
  | "busy"
  | "insecure"
  | "model-error"
  | "camera-error";

export type CameraSupport = "unknown" | "ok" | "insecure" | "no-camera";

/** Everything the frame loop mutates, kept out of React state so 30 frames a
 * second don't each re-render; React only hears about changes worth showing. */
export interface Session {
  /** Bumped by every start/stop, so a stale async start or frame callback
   * can tell it's been superseded and bail. */
  token: number;
  stream: MediaStream | null;
  video: HTMLVideoElement | null;
  frame: { kind: "video" | "animation"; id: number } | null;
  mod: LandmarkerModule | null;
  colors: OverlayColors | null;
  reduceMotion: boolean;
  aspect: number;
  lastVideoTime: number;
  lastReps: number;
  lastRepAt: number;
  lastKey: string;
  lastAngle: string;
  lastPublishAt: number;
  /** Mirrors the Voice toggle for the frame loop. */
  voice: boolean;
  coach: VoiceCoach | null;
  lastCue: string | null;
  /** Mirrors "Auto-log is on and there's an onFinish to call". */
  autoFinish: boolean;
  /** End-of-set is ignored until the count passes this (after Cancel). */
  autoDismissedAtReps: number;
  /** Reps the running countdown will log; null when none is running. */
  countdownReps: number | null;
  recording: ActiveRecording | null;
  /** The finished recording's object URL, revoked when it's dropped. */
  replayUrl: string | null;
  /** Unmounted: a recording that finishes stopping now is thrown away. */
  disposed: boolean;
}

export interface ActiveRecording {
  recorder: MediaRecorder;
  chunks: Blob[];
  mimeType: string;
  startedAt: Date;
  /** performance.now() at recorder start — timeline times are relative to it. */
  t0: number;
  stoppedAt: number | null;
  timeline: PoseTimeline;
  repMarks: number[];
  movement: CameraMovement;
  capped: boolean;
  /** Stopped to be thrown away (reset, new start, unmount), not replayed. */
  discard: boolean;
}

export function createSession(): Session {
  return {
    token: 0,
    stream: null,
    video: null,
    frame: null,
    mod: null,
    colors: null,
    reduceMotion: false,
    aspect: 16 / 9,
    lastVideoTime: -1,
    lastReps: 0,
    lastRepAt: -Infinity,
    lastKey: "",
    lastAngle: "",
    lastPublishAt: 0,
    voice: false,
    coach: null,
    lastCue: null,
    autoFinish: false,
    autoDismissedAtReps: 0,
    countdownReps: null,
    recording: null,
    replayUrl: null,
    disposed: false,
  };
}

// Ideal, not exact: phones and webcams pick their nearest mode. The pose model
// downsamples to 256 px anyway, so more resolution only costs upload time.
export const VIDEO_CONSTRAINTS: MediaStreamConstraints = {
  audio: false,
  video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
};

/** The current angle readout refreshes at most this often (ms) — reps, phase
 * and cues still update on the frame they change. */
export const ANGLE_REFRESH_MS = 100;

export function readCameraSupport(): CameraSupport {
  // Browsers hide navigator.mediaDevices entirely outside a secure context
  // (https or localhost), so check that first for the more useful message.
  if (window.isSecureContext === false) return "insecure";
  if (!navigator.mediaDevices?.getUserMedia) return "no-camera";
  return "ok";
}
export const serverCameraSupport = (): CameraSupport => "unknown";
export const readSpeechSupport = () =>
  "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
export const serverSpeechSupport = () => false;
export const subscribeNothing = () => () => {};

export function cameraErrorStatus(error: unknown): Status {
  const name = error && typeof error === "object" && "name" in error ? String(error.name) : "";
  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
    case "SecurityError":
      return "denied";
    case "NotFoundError":
    case "DevicesNotFoundError":
    case "OverconstrainedError":
      return "no-camera";
    case "NotReadableError":
    case "TrackStartError":
      return "busy";
    default:
      return "camera-error";
  }
}

export function errorText(error: unknown): string | null {
  return error instanceof Error && error.message ? error.message : null;
}

export function scheduleFrame(session: Session, callback: () => void): void {
  const video = session.video;
  // requestVideoFrameCallback fires once per decoded camera frame — no
  // wasted detections on repeated frames, no missed ones. rAF is the
  // fallback (older Firefox); the loop skips frames whose time hasn't moved.
  if (video && typeof video.requestVideoFrameCallback === "function") {
    session.frame = { kind: "video", id: video.requestVideoFrameCallback(callback) };
  } else {
    session.frame = { kind: "animation", id: requestAnimationFrame(callback) };
  }
}

export function cancelFrame(session: Session): void {
  const frame = session.frame;
  session.frame = null;
  if (!frame) return;
  if (frame.kind === "video") session.video?.cancelVideoFrameCallback(frame.id);
  else cancelAnimationFrame(frame.id);
}

/** Starts recording the camera stream for replay — video only (the stream
 * has no audio track). Skipped silently where MediaRecorder or every
 * candidate format is unsupported. */
export function beginRecording(
  session: Session,
  config: MovementConfig,
  onDone: (recording: ActiveRecording) => void,
): void {
  const stream = session.stream;
  if (!stream || typeof MediaRecorder === "undefined") return;
  const mimeType = pickRecordingMimeType((type) => MediaRecorder.isTypeSupported(type));
  if (!mimeType) return;
  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2_500_000 });
  } catch {
    return;
  }
  const recording: ActiveRecording = {
    recorder,
    chunks: [],
    mimeType: recorder.mimeType || mimeType,
    startedAt: new Date(),
    t0: performance.now(),
    stoppedAt: null,
    timeline: new PoseTimeline(keyJoints(config)),
    repMarks: [],
    movement: config.movement,
    capped: false,
    discard: false,
  };
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) recording.chunks.push(event.data);
  };
  recorder.onstop = () => {
    if (!recording.discard) onDone(recording);
    else recording.chunks.length = 0;
  };
  try {
    // A timeslice keeps the data flowing in chunks rather than one huge blob.
    recorder.start(1000);
  } catch {
    return;
  }
  session.recording = recording;
}

/** Stops the active recording; `keep` hands it to the replay, otherwise it's dropped. */
export function endRecording(session: Session, keep: boolean): void {
  const recording = session.recording;
  session.recording = null;
  if (!recording) return;
  recording.discard = !keep;
  recording.stoppedAt ??= performance.now();
  if (recording.recorder.state === "inactive") return;
  try {
    recording.recorder.stop();
  } catch {
    recording.discard = true;
  }
}

/** Stops the loop and every camera track (turning the camera light off).
 * Any recording still running is discarded unless it was ended (kept) first. */
export function endSession(session: Session): void {
  session.token++;
  endRecording(session, false);
  session.coach?.cancel();
  session.countdownReps = null;
  cancelFrame(session);
  session.stream?.getTracks().forEach((track) => track.stop());
  session.stream = null;
  if (session.video) {
    session.video.pause();
    session.video.srcObject = null;
  }
  session.lastVideoTime = -1;
}
