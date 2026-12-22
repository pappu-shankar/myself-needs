import type { CameraMovement } from "../../gym-types";
import { LM, SIDE_JOINTS, elevationAngle, type Side } from "./geometry";
import {
  seen,
  kneeAngle,
  hipAngle,
  armAngle,
  bothSides,
  frontKneeAngle,
  ankleSpread,
  sideOverlay,
  bothOverlay,
  SHOULDER_LINE,
  HIP_LINE,
  SIDE,
} from "./movement-measures";
import type { MovementConfig } from "./movement-types";

/** Lower-body and whole-body movement configs. See movement-types.ts for how a config is read. */
export const LOWER_BODY_CONFIGS: Record<
  Extract<CameraMovement, "squat" | "lunge" | "hinge" | "jumping_jack">,
  MovementConfig
> = {
  squat: {
    movement: "squat",
    view: "side",
    placement: "Side-on, camera at hip height, 2–3 m away so you're in frame head to feet.",
    sides: "one",
    required: {
      left: [SIDE.left.hip, SIDE.left.knee, SIDE.left.ankle],
      right: [SIDE.right.hip, SIDE.right.knee, SIDE.right.ankle],
    },
    // Knee angle: ~175° standing. With a typical 20–30° forward shin lean,
    // thighs parallel to the floor reads ~60–80°, so 80° is "full" and a
    // 120° half-squat is the shallowest dip that counts at all.
    driver: kneeAngle,
    startRef: 175,
    startAt: 160,
    endAt: 120,
    fullRange: 80,
    outIsEccentric: true,
    setupCue: "Stand tall, side-on to the camera, to start",
    partialCue: "Not counted — squat deeper",
    phaseLabels: { setup: "Get set", start: "Standing", end: "At depth" },
    formChecks: [
      {
        // Hip joint centre vs knee joint centre: level ≈ thighs parallel
        // (the hip crease sits a little below the hip centre and the top of
        // the knee a little above the knee centre, so those offsets roughly
        // cancel). 12° of slack absorbs landmark noise and smoothing lag.
        id: "squat_depth",
        message: "Go deeper",
        measure: (pose, side) => {
          const j = SIDE_JOINTS[side];
          if (!seen(pose, j.hip, j.knee)) return null;
          return elevationAngle(pose[j.hip], pose[j.knee]);
        },
        aggregate: "min",
        faultAbove: 12,
      },
    ],
    overlay: sideOverlay((j) => ({
      points: [j.shoulder, j.hip, j.knee, j.ankle],
      segments: [
        [j.shoulder, j.hip],
        [j.hip, j.knee],
        [j.knee, j.ankle],
      ],
      focus: [j.knee],
    })),
  },

  lunge: {
    movement: "lunge",
    view: "side",
    placement:
      "Side-on, whole body in frame. Forward or reverse lunges in place — walking lunges leave the frame.",
    sides: "one",
    required: {
      left: [SIDE.left.hip, SIDE.left.knee, SIDE.left.ankle],
      right: [SIDE.right.hip, SIDE.right.knee, SIDE.right.ankle],
    },
    // Front knee: ~175° standing, ~90° at the bottom of a full lunge.
    driver: (pose) => frontKneeAngle(pose),
    startRef: 175,
    startAt: 155,
    endAt: 120,
    fullRange: 90,
    outIsEccentric: true,
    setupCue: "Stand tall, side-on to the camera, to start",
    partialCue: "Not counted — sink lower",
    phaseLabels: { setup: "Get set", start: "Standing", end: "Down" },
    formChecks: [
      {
        // 20° short of the 90° front-thigh-parallel target.
        id: "lunge_depth",
        message: "Sink lower — front thigh toward parallel",
        measure: (pose) => frontKneeAngle(pose),
        aggregate: "min",
        faultAbove: 110,
      },
    ],
    overlay: (side) => {
      const near = SIDE_JOINTS[side];
      const leg = (j: (typeof SIDE_JOINTS)[Side]): [number, number][] => [
        [j.hip, j.knee],
        [j.knee, j.ankle],
      ];
      return {
        points: [
          near.shoulder,
          LM.leftHip,
          LM.rightHip,
          LM.leftKnee,
          LM.rightKnee,
          LM.leftAnkle,
          LM.rightAnkle,
        ],
        segments: [[near.shoulder, near.hip], ...leg(SIDE.left), ...leg(SIDE.right)],
        focus: [LM.leftKnee, LM.rightKnee],
      };
    },
  },

  hinge: {
    movement: "hinge",
    view: "side",
    placement: "Side-on, camera at hip height, head to feet in frame.",
    sides: "one",
    required: {
      left: [SIDE.left.shoulder, SIDE.left.hip, SIDE.left.knee],
      right: [SIDE.right.shoulder, SIDE.right.hip, SIDE.right.knee],
    },
    // Hip angle (shoulder–hip–knee): ~175° standing, ~80–100° at the bottom
    // of a Romanian deadlift, lower from the floor.
    driver: hipAngle,
    startRef: 175,
    startAt: 155,
    endAt: 125,
    fullRange: 90,
    outIsEccentric: true,
    setupCue: "Stand tall, side-on to the camera, to start",
    partialCue: "Not counted — hinge further",
    phaseLabels: { setup: "Get set", start: "Standing", end: "Hinged" },
    // Back rounding is the fault everyone wants flagged, but BlazePose has no
    // spine landmarks — shoulder and hip only — so a rounded back and a flat
    // one look identical. It's omitted rather than guessed. The one hinge
    // fault the landmarks DO show is the hinge collapsing into a squat.
    formChecks: [
      {
        // Conventional deadlifts bottom out around 100–130° of knee bend and
        // RDLs/swings well above that; under 90° the knees are doing the work.
        id: "hinge_knee_dominant",
        message: "Push your hips back — don't squat it",
        measure: kneeAngle,
        aggregate: "min",
        faultBelow: 90,
      },
    ],
    overlay: sideOverlay((j) => ({
      points: [j.shoulder, j.hip, j.knee, j.ankle],
      segments: [
        [j.shoulder, j.hip],
        [j.hip, j.knee],
        [j.knee, j.ankle],
      ],
      focus: [j.hip],
    })),
  },

  jumping_jack: {
    movement: "jumping_jack",
    view: "front",
    placement: "Facing the camera about 3 m back — whole body in frame with arms overhead.",
    sides: "both",
    required: {
      left: [SIDE.left.shoulder, SIDE.left.elbow, SIDE.left.hip, SIDE.left.ankle],
      right: [SIDE.right.shoulder, SIDE.right.elbow, SIDE.right.hip, SIDE.right.ankle],
    },
    // Arms drive the count (they travel ~140°, far more than the legs move);
    // the feet are a form check so a low-impact step-jack still counts.
    driver: bothSides(armAngle),
    startRef: 20,
    startAt: 45,
    endAt: 110,
    fullRange: 160,
    outIsEccentric: false,
    // Brisk jacks run ~2 a second, leaving ~300 ms outside the start zone.
    minRepMs: 250,
    setupCue: "Stand with feet together and arms down to start",
    partialCue: "Not counted — arms all the way up",
    phaseLabels: { setup: "Get set", start: "Arms down", end: "Arms up" },
    formChecks: [
      {
        id: "jack_arms",
        message: "Bring your arms all the way overhead",
        measure: bothSides(armAngle),
        aggregate: "max",
        faultBelow: 140,
      },
      {
        // ~1 hip width with feet together; a full jack lands at 3+.
        id: "jack_feet",
        message: "Jump your feet wider",
        measure: (pose) => ankleSpread(pose),
        aggregate: "max",
        faultBelow: 2,
      },
    ],
    overlay: bothOverlay(
      (j) => ({
        points: [j.shoulder, j.elbow, j.wrist, j.hip, j.knee, j.ankle],
        segments: [
          [j.shoulder, j.elbow],
          [j.elbow, j.wrist],
          [j.hip, j.knee],
          [j.knee, j.ankle],
        ],
        focus: [j.shoulder],
      }),
      { segments: [SHOULDER_LINE, HIP_LINE] },
    ),
  },
};
