import { describe, expect, it } from "vitest";
import type { WorkoutDetailEntry } from "@/modules/health";
import { cameraPlan } from "./camera-plan";

type Entry = Pick<WorkoutDetailEntry, "sets" | "target">;
const entry = (
  sets: Array<{ kind: string; completed: boolean; reps: number | null }>,
  targetReps: number | null,
) => ({ sets, target: targetReps === null ? null : { reps: targetReps } }) as unknown as Entry;

describe("cameraPlan", () => {
  it("targets the next open set, naming it", () => {
    const plan = cameraPlan(
      entry(
        [
          { kind: "working", completed: true, reps: 5 },
          { kind: "working", completed: false, reps: 8 },
        ],
        10,
      ),
    );
    expect(plan).toEqual({ setName: "set 2", targetReps: 8 });
  });

  it("falls back to the exercise target when the open set has no reps", () => {
    expect(
      cameraPlan(entry([{ kind: "working", completed: false, reps: null }], 10)).targetReps,
    ).toBe(10);
  });

  it("calls it an extra set once everything is done, or without an entry", () => {
    expect(cameraPlan(entry([{ kind: "working", completed: true, reps: 5 }], 10))).toEqual({
      setName: "an extra set",
      targetReps: 10,
    });
    expect(cameraPlan(null)).toEqual({ setName: "an extra set", targetReps: undefined });
  });
});
