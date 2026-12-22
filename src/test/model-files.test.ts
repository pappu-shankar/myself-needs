// @vitest-environment node
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The vendored MediaPipe files in public/models/ are not committed, so a
 * swapped or upgraded model would otherwise go unnoticed (F-57). MODEL.md
 * records each file's source, version, licence and SHA-256; this test holds
 * the files to it. Without the folder (fresh checkout, CI) the model checks
 * are skipped; the WASM runtime is still checked against node_modules.
 */

const ROOT = path.resolve(__dirname, "../..");
const MODELS_DIR = path.join(ROOT, "public/models");
const MODEL_MD = readFileSync(path.join(MODELS_DIR, "MODEL.md"), "utf8");
const FETCH_SCRIPT = readFileSync(path.join(ROOT, "scripts/fetch-fashion-models.sh"), "utf8");
const TASKS_VISION = path.join(ROOT, "node_modules/@mediapipe/tasks-vision");

interface Entry {
  file: string;
  sha256: string;
}

/** Table rows whose first cell is a `file` and last cell a `sha256`. */
const ENTRIES: Entry[] = [...MODEL_MD.matchAll(/^\| `([^`]+)` \|.*\| `([0-9a-f]{64})` \|$/gm)].map(
  (m) => ({ file: m[1], sha256: m[2] }),
);

function sha256(file: string): string {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

/** Every file under `dir`, relative to it, skipping MODEL.md and dotfiles. */
function listFiles(dir: string, prefix = ""): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (name.startsWith(".") || (prefix === "" && name === "MODEL.md")) return [];
    const full = path.join(dir, name);
    return statSync(full).isDirectory()
      ? listFiles(full, `${prefix}${name}/`)
      : [`${prefix}${name}`];
  });
}

const vendored = ENTRIES.filter((e) => !e.file.startsWith("wasm/"));
const wasm = ENTRIES.filter((e) => e.file.startsWith("wasm/"));
const haveModels = listFiles(MODELS_DIR).length > 0;

describe("MODEL.md", () => {
  it("lists the models and the WASM runtime", () => {
    expect(vendored.map((e) => e.file)).toEqual(
      expect.arrayContaining(["pose_landmarker_lite.task", "selfie_segmentation.tflite"]),
    );
    expect(wasm.length).toBeGreaterThan(0);
  });

  it("records every URL the fetch script downloads from", () => {
    const urls = [...FETCH_SCRIPT.matchAll(/https:\/\/[^\s"']+/g)].map((m) => m[0]);
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) expect(MODEL_MD).toContain(url);
  });

  it("names the installed @mediapipe/tasks-vision version", () => {
    const { version } = JSON.parse(readFileSync(path.join(TASKS_VISION, "package.json"), "utf8"));
    expect(MODEL_MD).toContain(`tasks-vision ${version}`);
  });

  it("has the checksum of every WASM file the package ships, and only those", () => {
    const shipped = readdirSync(path.join(TASKS_VISION, "wasm")).sort();
    expect(wasm.map((e) => e.file.slice("wasm/".length)).sort()).toEqual(shipped);
    for (const entry of wasm) {
      const file = path.join(TASKS_VISION, entry.file);
      expect({ file: entry.file, sha256: sha256(file) }).toEqual(entry);
    }
  });
});

describe.skipIf(!haveModels)("public/models matches MODEL.md", () => {
  it("has no file MODEL.md doesn't list", () => {
    const listed = new Set(ENTRIES.map((e) => e.file));
    expect(listFiles(MODELS_DIR).filter((f) => !listed.has(f))).toEqual([]);
  });

  it.each(ENTRIES.map((e) => [e.file, e] as const))("%s has the recorded SHA-256", (_, entry) => {
    const file = path.join(MODELS_DIR, entry.file);
    expect(existsSync(file)).toBe(true);
    expect({ file: entry.file, sha256: sha256(file) }).toEqual(entry);
  });
});
