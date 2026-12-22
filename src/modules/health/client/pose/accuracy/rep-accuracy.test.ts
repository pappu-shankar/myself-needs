// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { CAMERA_MOVEMENTS } from "../../../gym-types";
import { countReps, toleranceOf, type LabelledClip } from "./labelled-clip";
import { syntheticClips } from "./synthetic-clips";

/**
 * Rep counter accuracy on labelled clips (F-55): every clip is replayed
 * through the real counter and its count compared with the label. Clean
 * clips must be exact; noisy ones may be off by one. Real recordings go in
 * ./recorded (see README.md) and are picked up automatically.
 */

const RECORDED_DIR = path.join(__dirname, "recorded");

function recordedClips(): LabelledClip[] {
  return readdirSync(RECORDED_DIR)
    .filter((name) => name.endsWith(".json"))
    .map((name) => JSON.parse(readFileSync(path.join(RECORDED_DIR, name), "utf8")) as LabelledClip);
}

const clips = [...syntheticClips(), ...recordedClips()];
const results: Array<{ clip: LabelledClip; counted: number }> = [];

describe("rep counter accuracy on labelled clips", () => {
  it.each(CAMERA_MOVEMENTS)("has a clean and a noisy clip for %s", (movement) => {
    const kinds = clips.filter((c) => c.movement === movement).map((c) => c.kind);
    expect(kinds).toEqual(expect.arrayContaining(["clean", "noisy"]));
  });

  it.each(clips.map((clip) => [clip.name, clip] as const))("%s", (_name, clip) => {
    const counted = countReps(clip);
    results.push({ clip, counted });
    // The test name says which clip; the printed table says by how much.
    expect(Math.abs(counted - clip.expectedReps)).toBeLessThanOrEqual(toleranceOf(clip));
  });

  afterAll(() => {
    // Printed on every run, pass or fail, so the error per movement is visible.
    const lines = results.map(({ clip, counted }) =>
      [
        clip.name.padEnd(26),
        clip.source.padEnd(10),
        String(clip.expectedReps).padStart(8),
        String(counted).padStart(7),
        String(counted - clip.expectedReps).padStart(5),
        `±${toleranceOf(clip)}`.padStart(9),
      ].join(" "),
    );
    const header = "clip                       source     expected counted error tolerance";
    process.stdout.write(`\nRep counter accuracy\n${header}\n${lines.join("\n")}\n`);
  });
});
