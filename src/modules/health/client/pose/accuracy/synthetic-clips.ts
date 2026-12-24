import type { CameraMovement } from "../../../gym-types";
import type { Pose } from "../geometry";
import { getMovementConfig } from "../movements";
import { PoseTimeline, keyJoints } from "../replay";
import {
  curlPose,
  frontArmsPose,
  hingePose,
  lungePose,
  path,
  pressPose,
  pullupPose,
  pushupPose,
  squatPose,
} from "../test-poses";
import type { LabelledClip } from "./labelled-clip";

/**
 * TEST-ONLY synthetic labelled clips, one clean and one noisy per camera
 * movement, built from the stick figures in test-poses.ts and stored in the
 * replay's timeline format. Each set is scripted like a real one: a setup
 * hold, reps of varying depth and tempo, a rest in the start position, a
 * paused rep (held at the turnaround), a fidget at the start position
 * and a half-rep that goes three quarters of the way from `startAt` to
 * `endAt` — the
 * fidget and the half-rep must not count. The noisy clip adds landmark
 * jitter, visibility wobble, frame-time jitter, dropped detections and a
 * short occlusion. Everything comes from a seeded generator, so a run is
 * reproducible.
 */

interface MovementScript {
  /** Driver angle → 33 landmarks. */
  pose: (angle: number) => Pose;
  start: number;
  /** Turnaround of a full rep; reps vary around it by `depthJitter`, always
   * past the config's `endAt`. */
  full: number;
  depthJitter: number;
  /** Frames per half rep at ~30 fps. */
  steps: [min: number, max: number];
}

const SCRIPTS: Record<CameraMovement, MovementScript> = {
  squat: { pose: squatPose, start: 175, full: 85, depthJitter: 6, steps: [10, 18] },
  pushup: { pose: (a) => pushupPose(a), start: 170, full: 85, depthJitter: 5, steps: [10, 16] },
  curl: { pose: (a) => curlPose(a), start: 165, full: 45, depthJitter: 6, steps: [10, 18] },
  overhead_press: {
    pose: (a) => pressPose(a),
    start: 80,
    full: 172,
    depthJitter: 3,
    steps: [10, 16],
  },
  lunge: {
    pose: (a) => lungePose(a, a + 10),
    start: 175,
    full: 92,
    depthJitter: 5,
    steps: [12, 18],
  },
  hinge: { pose: (a) => hingePose(a), start: 175, full: 95, depthJitter: 5, steps: [12, 18] },
  pullup: {
    pose: (a) => pullupPose(a, { chinOverBar: a < 75 }),
    start: 170,
    full: 60,
    depthJitter: 5,
    steps: [12, 18],
  },
  lateral_raise: {
    pose: (a) => frontArmsPose(a),
    start: 15,
    full: 88,
    depthJitter: 4,
    steps: [10, 16],
  },
  jumping_jack: {
    pose: (a) => frontArmsPose(a, { feet: a > 90 ? 0.3 : 0.1 }),
    start: 20,
    full: 160,
    depthJitter: 5,
    steps: [5, 7],
  },
};

/** Full reps in every synthetic set. */
const FULL_REPS = 6;
const FRAME_MS = 33;

/** mulberry32: small, seedable, good enough for test noise. */
function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rand: () => number): number {
  const u = Math.max(rand(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

/** The driver angle for every frame of one scripted set. */
function setAngles(movement: CameraMovement, rand: () => number): number[] {
  const script = SCRIPTS[movement];
  const config = getMovementConfig(movement);
  const between = (min: number, max: number) => Math.round(min + (max - min) * rand());
  const hold = (angle: number, ms: number) => Array<number>(Math.round(ms / FRAME_MS)).fill(angle);
  const rep = (to: number, atTurnaroundMs = 100) => [
    ...path([script.start, to], between(...script.steps)).slice(1),
    ...hold(to, atTurnaroundMs),
    ...path([to, script.start], between(...script.steps)).slice(1),
    ...hold(script.start, between(150, 400)),
  ];
  const depth = () => script.full + (rand() * 2 - 1) * script.depthJitter;
  // Three quarters of the way from startAt to endAt: clearly leaves the start
  // zone and gets the "not counted" cue, but never reaches the end zone.
  const half = config.startAt + 0.75 * (config.endAt - config.startAt);
  // A fidget halfway from the start position to startAt: still in the start zone.
  const wobble = (config.startAt - script.start) * 0.5;

  return [
    ...hold(script.start, 700),
    ...rep(depth()),
    ...rep(depth()),
    ...rep(depth()),
    ...hold(script.start, 1500),
    ...path([script.start, script.start + wobble, script.start, script.start + wobble], 6),
    ...hold(script.start, 300),
    ...rep(depth(), 1000),
    ...rep(half),
    ...rep(depth()),
    ...rep(depth()),
    ...hold(script.start, 900),
  ];
}

function buildClip(movement: CameraMovement, kind: "clean" | "noisy", seed: number): LabelledClip {
  const rand = random(seed);
  const config = getMovementConfig(movement);
  const timeline = new PoseTimeline(keyJoints(config));
  const angles = setAngles(movement, rand);
  const noisy = kind === "noisy";
  // A ~300 ms occlusion (someone walks past) somewhere in the middle third.
  const occludedFrom = noisy ? between(rand, angles.length / 3, (2 * angles.length) / 3) : -1;

  let t = 0;
  angles.forEach((angle, i) => {
    t += noisy ? FRAME_MS + Math.round((rand() * 2 - 1) * 6) : FRAME_MS;
    const dropped = noisy && (rand() < 0.03 || (i >= occludedFrom && i < occludedFrom + 9));
    if (dropped) {
      timeline.add(t, null, "left");
      return;
    }
    const pose = SCRIPTS[movement].pose(angle);
    timeline.add(t, noisy ? jitter(pose, rand) : pose, "left");
  });

  return {
    name: `${movement} (${kind})`,
    movement,
    expectedReps: FULL_REPS,
    kind,
    aspectRatio: 1,
    source: "synthetic",
    frames: timeline.frames,
  };
}

function between(rand: () => number, min: number, max: number): number {
  return Math.round(min + (max - min) * rand());
}

/** About what the lite model shows on a steady body: a few pixels of
 * landmark wobble at 640 px and a visibility that breathes. */
const POSITION_SIGMA = 0.004;

function jitter(pose: Pose, rand: () => number): Pose {
  return pose.map((p) => ({
    ...p,
    x: p.x + gaussian(rand) * POSITION_SIGMA,
    y: p.y + gaussian(rand) * POSITION_SIGMA,
    visibility: Math.max(0, (p.visibility ?? 0) - rand() * 0.1),
  }));
}

const MOVEMENTS = Object.keys(SCRIPTS) as CameraMovement[];

export function syntheticClips(): LabelledClip[] {
  return MOVEMENTS.flatMap((movement, i) => [
    buildClip(movement, "clean", 1000 + i),
    buildClip(movement, "noisy", 2000 + i),
  ]);
}
