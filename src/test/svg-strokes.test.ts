import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * With `vectorEffect="non-scaling-stroke"` a stroke width is in screen pixels,
 * not viewBox units. A plan drawn in meters is tempted to use 0.05, which draws
 * a twentieth of a pixel (F-65). Any file using non-scaling strokes must keep
 * its widths at half a pixel or more.
 */
const SRC = path.join(process.cwd(), "src");

function tsx(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return tsx(full);
    return name.endsWith(".tsx") && !name.endsWith(".test.tsx") ? [full] : [];
  });
}

describe("non-scaling SVG strokes", () => {
  it("are at least half a pixel wide", () => {
    const tooThin = tsx(SRC).flatMap((file) => {
      const text = readFileSync(file, "utf8");
      if (!text.includes("non-scaling-stroke")) return [];
      return [...text.matchAll(/strokeWidth=\{(\d*\.?\d+)\}/g)]
        .filter((m) => Number(m[1]) < 0.5)
        .map((m) => `${path.relative(process.cwd(), file)}: strokeWidth={${m[1]}}`);
    });
    expect(tooThin).toEqual([]);
  });
});
