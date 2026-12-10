import type { RepCounterSnapshot } from "@/modules/health/client/pose/rep-counter";

/** "1.5 s" from milliseconds. */
export function formatSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)} s`;
}

/** The sentence a screen reader hears after a rep ("" before the first). */
export function repAnnouncement(snapshot: RepCounterSnapshot, targetReps?: number): string {
  if (snapshot.reps === 0) return "";
  const lastRep = snapshot.lastRep;
  return [
    `Rep ${snapshot.reps}${targetReps ? ` of ${targetReps}` : ""}.`,
    lastRep ? `Range of motion ${lastRep.romScore} percent.` : "",
    lastRep?.flags[0] ? `${lastRep.flags[0]}.` : "",
    targetReps && snapshot.reps === targetReps ? "Target reached." : "",
  ]
    .filter(Boolean)
    .join(" ");
}

/** Progress toward the target, 0 to 100 (0 with no target). */
export function targetPercent(reps: number, targetReps?: number): number {
  return targetReps ? Math.min(100, (reps / targetReps) * 100) : 0;
}

/** Changes in any of these are worth a re-render; the angle is throttled separately. */
export function snapshotKey(snap: RepCounterSnapshot): string {
  return [snap.movement, snap.reps, snap.phase, snap.cue, snap.visible, snap.setEnded].join("|");
}

/** The angle readout as published to React: "" when there is none. */
export function angleText(snap: RepCounterSnapshot): string {
  return snap.currentAngle === null ? "" : String(Math.round(snap.currentAngle));
}
