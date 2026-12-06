import { describe, expect, it } from "vitest";
import { RepCounter, type RepCounterSnapshot } from "@/modules/health/client/pose/rep-counter";
import {
  angleText,
  formatSeconds,
  repAnnouncement,
  snapshotKey,
  targetPercent,
} from "./rep-format";

const idle = () => new RepCounter({ movement: "squat" }).snapshot();

describe("formatSeconds", () => {
  it("shows one decimal", () => {
    expect(formatSeconds(1500)).toBe("1.5 s");
    expect(formatSeconds(0)).toBe("0.0 s");
  });
});

describe("repAnnouncement", () => {
  it("is silent before the first rep", () => {
    expect(repAnnouncement(idle(), 10)).toBe("");
  });

  it("names the rep, range of motion, first flag and the target", () => {
    const snap = {
      ...idle(),
      reps: 5,
      lastRep: { romScore: 82, flags: ["Knees caving"] },
    } as unknown as RepCounterSnapshot;
    expect(repAnnouncement(snap, 5)).toBe(
      "Rep 5 of 5. Range of motion 82 percent. Knees caving. Target reached.",
    );
    expect(repAnnouncement(snap)).toBe("Rep 5. Range of motion 82 percent. Knees caving.");
  });
});

describe("targetPercent", () => {
  it("is capped at 100 and zero without a target", () => {
    expect(targetPercent(3, 6)).toBe(50);
    expect(targetPercent(9, 6)).toBe(100);
    expect(targetPercent(3)).toBe(0);
  });
});

describe("snapshotKey and angleText", () => {
  it("changes with the rep count but not with the angle", () => {
    const a = idle();
    expect(snapshotKey({ ...a, reps: 1 })).not.toBe(snapshotKey(a));
    expect(snapshotKey({ ...a, currentAngle: 90 })).toBe(snapshotKey({ ...a, currentAngle: 100 }));
  });

  it("rounds the angle and is empty without one", () => {
    expect(angleText({ ...idle(), currentAngle: 91.6 })).toBe("92");
    expect(angleText({ ...idle(), currentAngle: null })).toBe("");
  });
});
