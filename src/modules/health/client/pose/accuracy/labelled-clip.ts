import type { CameraMovement } from "../../../gym-types";
import { RepCounter } from "../rep-counter";
import { framePose, type TimelineFrame } from "../replay";

/**
 * TEST-ONLY. A labelled clip: a landmark timeline in the same format the set
 * replay records (`PoseTimeline` in replay.ts), plus the rep count a person
 * counted by eye. The accuracy test replays each clip through the real
 * `RepCounter` and compares. See README.md in this folder.
 */
export interface LabelledClip {
  /** Short, unique, used in the test name and the printed table. */
  name: string;
  movement: CameraMovement;
  /** Reps a person counted watching the set. */
  expectedReps: number;
  /** "clean": exact landmarks, must count exactly. "noisy": jitter, dropped
   * frames and occlusion, may be off by `NOISY_TOLERANCE`. Real recordings
   * are "noisy". */
  kind: "clean" | "noisy";
  /** Video width / height when recorded; 1 for the synthetic clips. */
  aspectRatio: number;
  /** Where the clip came from ("synthetic", or who recorded it and how). */
  source: string;
  frames: TimelineFrame[];
}

/** Allowed |counted − expected| per clip kind. */
export const CLEAN_TOLERANCE = 0;
export const NOISY_TOLERANCE = 1;

export function toleranceOf(clip: LabelledClip): number {
  return clip.kind === "clean" ? CLEAN_TOLERANCE : NOISY_TOLERANCE;
}

/** Runs the clip through a fresh counter, frame by frame, as the camera loop does. */
export function countReps(clip: LabelledClip): number {
  const counter = new RepCounter({ movement: clip.movement, aspectRatio: clip.aspectRatio });
  let reps = 0;
  for (const frame of clip.frames) {
    reps = counter.update(frame.t, framePose(frame)).reps;
  }
  return reps;
}
