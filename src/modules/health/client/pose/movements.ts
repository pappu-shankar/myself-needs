import type { CameraMovement } from "../../gym-types";
import type { Side } from "./geometry";
import { LOWER_BODY_CONFIGS } from "./movement-configs-lower";
import { UPPER_BODY_CONFIGS } from "./movement-configs-upper";
import type { MovementConfig } from "./movement-types";

export type { FormCheck, MovementConfig, MovementOverlay } from "./movement-types";

/** Every camera movement, in picker order. The configs live in
 * movement-configs-*.ts; the model behind them is described in movement-types.ts. */
export const MOVEMENT_CONFIGS: Record<CameraMovement, MovementConfig> = {
  squat: LOWER_BODY_CONFIGS.squat,
  pushup: UPPER_BODY_CONFIGS.pushup,
  curl: UPPER_BODY_CONFIGS.curl,
  overhead_press: UPPER_BODY_CONFIGS.overhead_press,
  lunge: LOWER_BODY_CONFIGS.lunge,
  hinge: LOWER_BODY_CONFIGS.hinge,
  pullup: UPPER_BODY_CONFIGS.pullup,
  lateral_raise: UPPER_BODY_CONFIGS.lateral_raise,
  jumping_jack: LOWER_BODY_CONFIGS.jumping_jack,
};

export function getMovementConfig(movement: CameraMovement): MovementConfig {
  return MOVEMENT_CONFIGS[movement];
}

/** Does the driver angle close (squat) or open (press) on the way out? */
export function movementDirection(config: MovementConfig): "closing" | "opening" {
  return config.endAt < config.startAt ? "closing" : "opening";
}

/** The landmarks that must be visible to count, for the chosen side. */
export function requiredLandmarks(config: MovementConfig, side: Side): number[] {
  const shared = config.required.shared ?? [];
  if (config.sides === "both") {
    return [...config.required.left, ...config.required.right, ...shared];
  }
  return [...config.required[side], ...shared];
}

/** 0–100: how far a rep's turnaround got from `startRef` toward `fullRange`.
 * The same formula serves both directions because the sign of the
 * numerator and denominator flip together. */
export function romScore(config: MovementConfig, peak: number): number {
  const progress = (peak - config.startRef) / (config.fullRange - config.startRef);
  return Math.round(100 * Math.min(1, Math.max(0, progress)));
}
