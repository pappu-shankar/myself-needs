import type { CameraMovement } from "../../gym-types";
import { LM, SIDE_JOINTS, inclinationFromVertical, jointAngle, lineDeviation } from "./geometry";
import {
  seen,
  elbowAngle,
  armAngle,
  bothSides,
  noseAboveWrists,
  earShoulderGap,
  wristsAboveShoulders,
  sideOverlay,
  bothOverlay,
  SHOULDER_LINE,
  SIDE,
} from "./movement-measures";
import type { MovementConfig } from "./movement-types";

/** Upper-body movement configs. See movement-types.ts for how a config is read. */
export const UPPER_BODY_CONFIGS: Record<
  Extract<CameraMovement, "pushup" | "curl" | "overhead_press" | "pullup" | "lateral_raise">,
  MovementConfig
> = {
  pushup: {
    movement: "pushup",
    view: "side",
    placement:
      "Side-on with the camera at floor level about 2 m away — shoulders, hips and ankles in frame.",
    sides: "one",
    required: {
      left: [SIDE.left.shoulder, SIDE.left.elbow, SIDE.left.wrist, SIDE.left.hip, SIDE.left.ankle],
      right: [
        SIDE.right.shoulder,
        SIDE.right.elbow,
        SIDE.right.wrist,
        SIDE.right.hip,
        SIDE.right.ankle,
      ],
    },
    // Elbow angle: ~170° arms straight, ~80–90° with the chest a fist off
    // the floor (upper arm about parallel to it).
    driver: elbowAngle,
    startRef: 170,
    startAt: 150,
    endAt: 115,
    fullRange: 85,
    outIsEccentric: true,
    // A horizontal torso is what makes this a push-up rather than someone
    // standing and bending their arms: shoulder→hip must be closer to
    // horizontal than vertical.
    positionCue: (pose, side) => {
      const j = SIDE_JOINTS[side];
      if (!seen(pose, j.shoulder, j.hip)) return null;
      return inclinationFromVertical(pose[j.hip], pose[j.shoulder]) < 45
        ? "Get into a plank, side-on to the camera"
        : null;
    },
    setupCue: "Get into a plank with straight arms",
    partialCue: "Not counted — lower your chest further",
    phaseLabels: { setup: "Get set", start: "Arms straight", end: "Chest down" },
    formChecks: [
      {
        // Shoulder–hip–ankle should be a straight line. 20° of bend is
        // clearly visible on video yet well above the lite model's noise.
        id: "pushup_hip_sag",
        message: "Hips sagging — brace your core",
        measure: (pose, side) => {
          const j = SIDE_JOINTS[side];
          if (!seen(pose, j.shoulder, j.hip, j.ankle)) return null;
          return lineDeviation(pose[j.shoulder], pose[j.hip], pose[j.ankle]);
        },
        aggregate: "max",
        faultAbove: 20,
      },
      {
        id: "pushup_hip_pike",
        message: "Hips too high — keep a straight line",
        measure: (pose, side) => {
          const j = SIDE_JOINTS[side];
          if (!seen(pose, j.shoulder, j.hip, j.ankle)) return null;
          return lineDeviation(pose[j.shoulder], pose[j.hip], pose[j.ankle]);
        },
        aggregate: "min",
        faultBelow: -20,
      },
    ],
    overlay: sideOverlay((j) => ({
      points: [j.shoulder, j.elbow, j.wrist, j.hip, j.knee, j.ankle],
      segments: [
        [j.shoulder, j.elbow],
        [j.elbow, j.wrist],
        [j.shoulder, j.hip],
        [j.hip, j.knee],
        [j.knee, j.ankle],
      ],
      focus: [j.elbow],
    })),
  },

  curl: {
    movement: "curl",
    view: "side",
    placement:
      "Side-on with the working arm toward the camera, hips to hands in frame. Counts the near arm.",
    sides: "one",
    required: {
      left: [SIDE.left.shoulder, SIDE.left.elbow, SIDE.left.wrist, SIDE.left.hip],
      right: [SIDE.right.shoulder, SIDE.right.elbow, SIDE.right.wrist, SIDE.right.hip],
    },
    // The curl is the press inverted: the rep starts with the arm OPEN
    // (~165°) and the turnaround is the closed elbow (~40–50° at the top),
    // so leaving the start is the lifting (concentric) half.
    driver: elbowAngle,
    startRef: 165,
    startAt: 140,
    endAt: 80,
    fullRange: 45,
    outIsEccentric: false,
    setupCue: "Let your arm hang straight to start",
    partialCue: "Not counted — curl all the way up",
    phaseLabels: { setup: "Get set", start: "Arm down", end: "Curled" },
    formChecks: [
      {
        // Angle between torso and upper arm. Strict curls let the elbow come
        // forward ~10–25° at the top; past 35° the front delt is lifting.
        id: "curl_elbow_drift",
        message: "Keep your elbow pinned to your side",
        measure: (pose, side) => {
          const j = SIDE_JOINTS[side];
          if (!seen(pose, j.hip, j.shoulder, j.elbow)) return null;
          return jointAngle(pose[j.hip], pose[j.shoulder], pose[j.elbow]);
        },
        aggregate: "max",
        faultAbove: 35,
      },
      {
        // Torso lean change within one rep. Swinging/cheat curls rock 15–30°;
        // a still torso moves only a few degrees (mostly landmark noise).
        id: "curl_torso_swing",
        message: "Don't swing — keep your torso still",
        measure: (pose, side) => {
          const j = SIDE_JOINTS[side];
          if (!seen(pose, j.hip, j.shoulder)) return null;
          return inclinationFromVertical(pose[j.hip], pose[j.shoulder]);
        },
        aggregate: "range",
        faultAbove: 15,
      },
    ],
    overlay: sideOverlay((j) => ({
      points: [j.hip, j.shoulder, j.elbow, j.wrist],
      segments: [
        [j.hip, j.shoulder],
        [j.shoulder, j.elbow],
        [j.elbow, j.wrist],
      ],
      focus: [j.elbow],
    })),
  },

  overhead_press: {
    movement: "overhead_press",
    view: "front",
    placement: "Facing the camera, far enough back that your hands stay in frame at full lockout.",
    sides: "both",
    required: {
      left: [SIDE.left.shoulder, SIDE.left.elbow, SIDE.left.wrist],
      right: [SIDE.right.shoulder, SIDE.right.elbow, SIDE.right.wrist],
    },
    // Front-on elbow angle: ~70–90° with the weight racked at the
    // shoulders, ~170°+ locked out overhead. Arms hanging at the sides ALSO
    // read ~170°, hence `endRequires` below.
    driver: bothSides(elbowAngle),
    startRef: 80,
    startAt: 105,
    endAt: 140,
    fullRange: 170,
    outIsEccentric: false,
    endRequires: wristsAboveShoulders,
    setupCue: "Rack the weight at shoulder height to start",
    partialCue: "Not counted — press all the way up",
    phaseLabels: { setup: "Get set", start: "Racked", end: "Overhead" },
    formChecks: [
      {
        id: "press_lockout",
        message: "Lock out fully overhead",
        measure: bothSides(elbowAngle),
        aggregate: "peak",
        faultBelow: 160,
      },
    ],
    overlay: bothOverlay(
      (j) => ({
        points: [j.shoulder, j.elbow, j.wrist],
        segments: [
          [j.shoulder, j.elbow],
          [j.elbow, j.wrist],
        ],
        focus: [j.elbow],
      }),
      { segments: [SHOULDER_LINE] },
    ),
  },

  pullup: {
    movement: "pullup",
    view: "front",
    placement: "Facing the camera, far enough back to see your hands on the bar down to your hips.",
    sides: "both",
    required: {
      left: [SIDE.left.shoulder, SIDE.left.elbow, SIDE.left.wrist],
      right: [SIDE.right.shoulder, SIDE.right.elbow, SIDE.right.wrist],
    },
    // Front-on elbow angle: ~170° in a dead hang. The top depends on grip
    // width (~40° close chin-up, ~85° wide pull-up), so the turnaround is a
    // generous 100° and chin height is checked separately below.
    driver: bothSides(elbowAngle),
    startRef: 170,
    startAt: 145,
    endAt: 100,
    fullRange: 70,
    outIsEccentric: false,
    positionCue: (pose) =>
      wristsAboveShoulders(pose) ? null : "Hang from the bar — hands above your head",
    setupCue: "Hang from the bar with straight arms to start",
    partialCue: "Not counted — pull higher",
    phaseLabels: { setup: "Get set", start: "Hanging", end: "Top" },
    formChecks: [
      {
        // Geometrically the chin clears the bar at ~0.2 torso lengths of
        // nose-above-wrists (the bar sits in the palm above the wrist, the
        // chin below the nose); 0.1 is deliberately lenient so smoothing lag
        // at the top doesn't nag a good rep. Skipped (null) when the nose or
        // hips aren't visible, e.g. filmed from behind.
        id: "pullup_chin",
        message: "Pull until your chin clears the bar",
        measure: (pose) => noseAboveWrists(pose),
        aggregate: "max",
        faultBelow: 0.1,
      },
    ],
    overlay: bothOverlay(
      (j) => ({
        points: [j.shoulder, j.elbow, j.wrist],
        segments: [
          [j.shoulder, j.elbow],
          [j.elbow, j.wrist],
        ],
        focus: [j.elbow],
      }),
      { points: [LM.nose], segments: [SHOULDER_LINE] },
    ),
  },

  lateral_raise: {
    movement: "lateral_raise",
    view: "front",
    placement: "Facing the camera, head to hips in frame with room for your arms out to the side.",
    sides: "both",
    required: {
      left: [SIDE.left.hip, SIDE.left.shoulder, SIDE.left.elbow],
      right: [SIDE.right.hip, SIDE.right.shoulder, SIDE.right.elbow],
    },
    // Arm abduction: ~15° hanging, 90° at shoulder height.
    driver: bothSides(armAngle),
    startRef: 15,
    startAt: 35,
    endAt: 65,
    fullRange: 90,
    outIsEccentric: false,
    setupCue: "Arms by your sides to start",
    partialCue: "Not counted — raise to shoulder height",
    phaseLabels: { setup: "Get set", start: "Arms down", end: "Raised" },
    formChecks: [
      {
        id: "raise_too_high",
        message: "Stop at shoulder height",
        measure: bothSides(armAngle),
        aggregate: "max",
        faultAbove: 110,
      },
      {
        // Drop in the ear-to-shoulder gap from the start of the rep. Normal
        // scapular rotation lifts the shoulder landmark ~1–2 cm at 90°; 0.15
        // shoulder widths (~5–6 cm) is a real shrug.
        id: "raise_shrug",
        message: "Keep your shoulders down — don't shrug",
        measure: (pose) => earShoulderGap(pose),
        aggregate: "drop",
        faultAbove: 0.15,
      },
    ],
    overlay: bothOverlay(
      (j) => ({
        points: [j.hip, j.shoulder, j.elbow, j.wrist],
        segments: [
          [j.hip, j.shoulder],
          [j.shoulder, j.elbow],
          [j.elbow, j.wrist],
        ],
        focus: [j.shoulder],
      }),
      { segments: [SHOULDER_LINE] },
    ),
  },
};
