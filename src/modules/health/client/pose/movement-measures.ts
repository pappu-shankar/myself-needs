/** Per-frame measurements and overlay builders shared by the movement configs. */
import {
  LM,
  SIDE_JOINTS,
  allVisible,
  distance,
  jointAngle,
  midpoint,
  type Pose,
  type Side,
} from "./geometry";
import type { MovementOverlay } from "./movement-types";

/** Below this, a landmark is treated as not seen for a measurement. 0.5 is
 * MediaPipe's own default presence/visibility cut-off. */
export const MEASURE_VISIBILITY = 0.5;

export function seen(pose: Pose, ...indices: number[]): boolean {
  return allVisible(pose, indices, MEASURE_VISIBILITY);
}

export function elbowAngle(pose: Pose, side: Side): number | null {
  const j = SIDE_JOINTS[side];
  if (!seen(pose, j.shoulder, j.elbow, j.wrist)) return null;
  return jointAngle(pose[j.shoulder], pose[j.elbow], pose[j.wrist]);
}

export function kneeAngle(pose: Pose, side: Side): number | null {
  const j = SIDE_JOINTS[side];
  if (!seen(pose, j.hip, j.knee, j.ankle)) return null;
  return jointAngle(pose[j.hip], pose[j.knee], pose[j.ankle]);
}

export function hipAngle(pose: Pose, side: Side): number | null {
  const j = SIDE_JOINTS[side];
  if (!seen(pose, j.shoulder, j.hip, j.knee)) return null;
  return jointAngle(pose[j.shoulder], pose[j.hip], pose[j.knee]);
}

/** Shoulder abduction/flexion: the angle at the shoulder between the torso
 * (toward the hip) and the upper arm. ~15° hanging, 90° arm horizontal,
 * ~170° straight overhead. */
export function armAngle(pose: Pose, side: Side): number | null {
  const j = SIDE_JOINTS[side];
  if (!seen(pose, j.hip, j.shoulder, j.elbow)) return null;
  return jointAngle(pose[j.hip], pose[j.shoulder], pose[j.elbow]);
}

/** Mean of the left and right measurement, or whichever one is visible. */
export function bothSides(measure: (pose: Pose, side: Side) => number | null) {
  return (pose: Pose): number | null => {
    const left = measure(pose, "left");
    const right = measure(pose, "right");
    if (left === null) return right;
    if (right === null) return left;
    return (left + right) / 2;
  };
}

/** +1 facing +x, -1 facing -x, 0 unknown. The nose sits forward of the hips
 * when side-on; 0.02 (aspect-space units, ~4 cm for a person filling the
 * frame) is the dead zone below which the person is facing the camera. */
export function facingDirection(pose: Pose): number {
  if (!seen(pose, LM.nose, LM.leftHip, LM.rightHip)) return 0;
  const dx = pose[LM.nose].x - midpoint(pose[LM.leftHip], pose[LM.rightHip]).x;
  if (Math.abs(dx) < 0.02) return 0;
  return Math.sign(dx);
}

/**
 * The front leg's knee angle in a lunge: the leg whose ankle is further in
 * the direction the person faces. Falls back to the more-bent knee when the
 * facing direction is unclear (both knees bend in a lunge, the front one at
 * least as much), and to the only measurable knee when one leg is hidden.
 */
export function frontKneeAngle(pose: Pose): number | null {
  const left = kneeAngle(pose, "left");
  const right = kneeAngle(pose, "right");
  if (left === null || right === null) return left ?? right;
  const facing = facingDirection(pose);
  if (facing === 0) return Math.min(left, right);
  return (pose[LM.leftAnkle].x - pose[LM.rightAnkle].x) * facing > 0 ? left : right;
}

/** Nose height above the hands, in torso lengths (shoulder-mid to hip-mid):
 * negative while hanging, positive once the face is above the bar. */
export function noseAboveWrists(pose: Pose): number | null {
  if (
    !seen(
      pose,
      LM.nose,
      LM.leftWrist,
      LM.rightWrist,
      LM.leftShoulder,
      LM.rightShoulder,
      LM.leftHip,
      LM.rightHip,
    )
  ) {
    return null;
  }
  const wrists = midpoint(pose[LM.leftWrist], pose[LM.rightWrist]);
  const torso = distance(
    midpoint(pose[LM.leftShoulder], pose[LM.rightShoulder]),
    midpoint(pose[LM.leftHip], pose[LM.rightHip]),
  );
  if (torso <= 0) return null;
  return (wrists.y - pose[LM.nose].y) / torso;
}

/** Vertical ear-to-shoulder gap in shoulder widths, averaged over the
 * visible ears. Shrugging lifts the shoulders toward the ears and shrinks
 * it; dividing by shoulder width keeps it independent of camera distance. */
export function earShoulderGap(pose: Pose): number | null {
  if (!seen(pose, LM.leftShoulder, LM.rightShoulder)) return null;
  const width = distance(pose[LM.leftShoulder], pose[LM.rightShoulder]);
  if (width <= 0) return null;
  const gaps: number[] = [];
  for (const side of ["left", "right"] as const) {
    const j = SIDE_JOINTS[side];
    if (seen(pose, j.ear)) gaps.push(pose[j.shoulder].y - pose[j.ear].y);
  }
  if (gaps.length === 0) return null;
  return gaps.reduce((a, b) => a + b, 0) / gaps.length / width;
}

/** Ankle spread in hip widths: ~1 with feet together, 3+ in a jack. */
export function ankleSpread(pose: Pose): number | null {
  if (!seen(pose, LM.leftAnkle, LM.rightAnkle, LM.leftHip, LM.rightHip)) return null;
  const hips = distance(pose[LM.leftHip], pose[LM.rightHip]);
  if (hips <= 0) return null;
  return distance(pose[LM.leftAnkle], pose[LM.rightAnkle]) / hips;
}

/** Every visible arm has its wrist above its shoulder (and at least one
 * arm is visible). */
export function wristsAboveShoulders(pose: Pose): boolean {
  let measured = 0;
  for (const side of ["left", "right"] as const) {
    const j = SIDE_JOINTS[side];
    if (!seen(pose, j.shoulder, j.wrist)) continue;
    measured++;
    if (pose[j.wrist].y >= pose[j.shoulder].y) return false;
  }
  return measured > 0;
}

export function sideOverlay(
  pick: (j: (typeof SIDE_JOINTS)[Side]) => {
    points: number[];
    segments: [number, number][];
    focus: number[];
  },
) {
  return (side: Side): MovementOverlay => pick(SIDE_JOINTS[side]);
}

export function bothOverlay(
  pick: (j: (typeof SIDE_JOINTS)[Side]) => {
    points: number[];
    segments: [number, number][];
    focus: number[];
  },
  extra: { points?: number[]; segments?: [number, number][] } = {},
) {
  return (): MovementOverlay => {
    const l = pick(SIDE_JOINTS.left);
    const r = pick(SIDE_JOINTS.right);
    return {
      points: [...l.points, ...r.points, ...(extra.points ?? [])],
      segments: [...l.segments, ...r.segments, ...(extra.segments ?? [])],
      focus: [...l.focus, ...r.focus],
    };
  };
}

export const SHOULDER_LINE: [number, number] = [LM.leftShoulder, LM.rightShoulder];
export const HIP_LINE: [number, number] = [LM.leftHip, LM.rightHip];

export const SIDE = SIDE_JOINTS;
