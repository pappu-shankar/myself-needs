import type { WorkoutDetailEntry } from "@/modules/health";
import { setLabels } from "./format";

/**
 * What the camera counter is for: the entry's next open set (its name and rep
 * target), or "an extra set" when every set is already done.
 */
export function cameraPlan(entry: Pick<WorkoutDetailEntry, "sets" | "target"> | null): {
  setName: string;
  targetReps: number | undefined;
} {
  const next = entry?.sets.findIndex((s) => !s.completed) ?? -1;
  if (entry && next >= 0) {
    return {
      setName: setLabels(entry.sets)[next].name.toLowerCase(),
      targetReps: entry.sets[next].reps ?? entry.target?.reps ?? undefined,
    };
  }
  return { setName: "an extra set", targetReps: entry?.target?.reps ?? undefined };
}
