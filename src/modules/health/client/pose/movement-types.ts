import type { CameraMovement } from "../../gym-types";
import type { Pose, Side } from "./geometry";

/**
 * One config per camera movement: which joint angle drives the rep, where
 * the rep turns around, what "full range" means, and which form faults can
 * honestly be seen from 33 BlazePose landmarks.
 *
 * Every rep is modelled the same way: the driver angle starts in a START
 * zone (standing tall, arms straight, bar racked…), travels past `endAt`
 * into the END zone (the turnaround: the bottom of a squat, the top of a
 * curl), and comes back past `startAt`. The gap between `startAt` and
 * `endAt` is the hysteresis band — a driver wobbling inside it never flips
 * phase, so landmark jitter can't count a rep on its own. The direction is
 * implied: `endAt < startAt` means the angle closes during the rep (squat),
 * `endAt > startAt` means it opens (press, raises).
 *
 * Thresholds were chosen from typical joint-angle ranges for each lift
 * (published motion-capture norms plus measuring stick-figure poses), then
 * widened so a noisy lite-model landmark (a few degrees of jitter) and the
 * rep counter's ~60 ms smoothing lag can't push a genuine rep out of range.
 * They have NOT been calibrated against live video yet — record a few sets
 * per movement and compare before tightening any of them.
 *
 * Angles are measured in aspect-corrected image coordinates (geometry.ts),
 * which is why most movements want a specific camera view: a side view for
 * sagittal-plane lifts (the knee/elbow/hip angle is in the image plane), a
 * front view for frontal-plane ones (arm abduction, both arms at once).
 */

export type CameraView = "side" | "front";

/** How a form check's per-frame measurements over one rep collapse into one
 * number: extreme values, the value at the driver's turnaround, the spread,
 * or how far it fell from where the rep started. */
export type FormAggregate = "max" | "min" | "peak" | "range" | "drop";

export interface FormCheck {
  /** Stable key — e.g. for counting how often a fault happened. */
  id: string;
  /** Short cue shown to the user when the fault fires. */
  message: string;
  /** Per-frame measurement; null when the landmarks it needs aren't
   * visible, in which case the frame is skipped (never guessed). */
  measure: (pose: Pose, side: Side) => number | null;
  aggregate: FormAggregate;
  faultAbove?: number;
  faultBelow?: number;
}

export interface MovementOverlay {
  points: readonly number[];
  segments: readonly (readonly [number, number])[];
  /** The joint(s) whose angle drives the count — drawn emphasised. */
  focus: readonly number[];
}

export interface MovementConfig {
  movement: CameraMovement;
  view: CameraView;
  /** Camera placement guidance shown next to the movement picker. */
  placement: string;
  /** "one": side-on, measure the side facing the camera. "both": front-on,
   * average left and right. */
  sides: "one" | "both";
  /** Landmarks that must be visible to count: the chosen side's list for
   * "one", both lists for "both", plus `shared` either way. */
  required: { left: readonly number[]; right: readonly number[]; shared?: readonly number[] };
  /** The angle (degrees) that drives the count. */
  driver: (pose: Pose, side: Side) => number | null;
  /** Typical driver value at the start position — 0 % on the ROM scale. */
  startRef: number;
  /** Back in the start zone once the driver passes this (completes a rep). */
  startAt: number;
  /** In the end zone (turnaround reached) once the driver passes this. */
  endAt: number;
  /** End-range of a full rep — 100 % on the ROM scale. */
  fullRange: number;
  /** Whether leaving the start position is the lowering (eccentric) half. */
  outIsEccentric: boolean;
  /** Overrides the counter's default minimum rep duration. */
  minRepMs?: number;
  /** Extra condition before the end zone counts (e.g. press: wrists overhead). */
  endRequires?: (pose: Pose, side: Side) => boolean;
  /** A cue when the body isn't in a position this movement can be counted
   * from at all (e.g. push-ups while standing); counting pauses meanwhile. */
  positionCue?: (pose: Pose, side: Side) => string | null;
  /** Shown until the first start position is seen. */
  setupCue: string;
  /** Shown after a movement that went most of the way but never reached `endAt`. */
  partialCue: string;
  phaseLabels: { setup: string; start: string; end: string };
  formChecks: readonly FormCheck[];
  overlay: (side: Side) => MovementOverlay;
}
