// @vitest-environment node
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { expectRatchet } from "./ratchet";

/** Layering rules from docs/architecture/system-design.md. */

const SRC = path.join(process.cwd(), "src");
const MAX_LINES = 400;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const files = walk(SRC)
  .filter((file) => /\.tsx?$/.test(file) && !/\.(test|stories)\.tsx?$|\.d\.ts$/.test(file))
  .filter((file) => !file.startsWith(path.join(SRC, "test")))
  .map((file) => ({
    file: path.relative(process.cwd(), file),
    text: readFileSync(file, "utf8"),
  }));

const MODULES = readdirSync(path.join(SRC, "modules"));
const OWNERS = [...MODULES, "shared"];

function specifiers(text: string): string[] {
  return [...text.matchAll(/(?:from|import\()\s*["']([^"']+)["']/g)].map((match) => match[1]);
}

const moduleFiles = files.filter(
  ({ file }) => file.startsWith("src/modules/") && !file.startsWith("src/modules/core/"),
);

describe("Layers", () => {
  // `core` is the shared kernel and is imported by path on purpose.
  it("app/ reaches a module only through its public entry points", () => {
    const PUBLIC = /^@\/modules\/(core\/.*|[^/]+(\/(index|contracts)|\/(actions|client)(\/.*)?)?)$/;
    const offenders = files
      .filter(({ file }) => file.startsWith("src/app/") || file.startsWith("src/components/"))
      .flatMap(({ file, text }) =>
        specifiers(text)
          .filter((spec) => spec.startsWith("@/modules/") && !PUBLIC.test(spec))
          .map((spec) => `${file} -> ${spec}`),
      );
    expectRatchet("deep-imports", offenders, OWNERS);
  });

  it("only db/ builds queries; services may only open transactions", () => {
    const offenders = [
      ...moduleFiles.filter(({ file }) => !/\/db\//.test(file)),
      ...files.filter(({ file }) => file.startsWith("src/app/")),
    ]
      .filter(
        ({ text }) =>
          /from ["']drizzle-orm["']/.test(text) || /getDb\(\)(?!\s*\.transaction\b)/.test(text),
      )
      .map(({ file }) => file);
    expectRatchet("queries-outside-db", offenders, OWNERS);
  });

  it("actions validate through a schema, not by hand", () => {
    const offenders = moduleFiles
      .filter(({ text }) => /defineFormAction\(\s*(async\b|\(|_?\w+\s*=>)/.test(text))
      .map(({ file }) => file);
    expectRatchet("handler-only-actions", offenders, OWNERS);
  });

  it("modules do not name app URLs to revalidate", () => {
    const offenders = moduleFiles
      .filter(({ text }) => /\brevalidatePath\(/.test(text))
      .map(({ file }) => file);
    expectRatchet("revalidate-in-modules", offenders, OWNERS);
  });

  it("marks every module's server entry as server-only", () => {
    const offenders = files
      .filter(({ file }) => /^src\/modules\/(?!core\/)[^/]+\/index\.ts$/.test(file))
      .filter(({ text }) => !text.startsWith('import "server-only";'))
      .map(({ file }) => file);
    expect(offenders).toEqual([]);
  });

  // A cache shared across requests would serve one user's vault to another.
  it("never caches vault data across requests", () => {
    const offenders = files
      .filter(({ text }) => /["']use cache|\bunstable_cache\b|\bcacheLife\(/.test(text))
      .map(({ file }) => file);
    expect(offenders).toEqual([]);
  });
});

describe("Code health", () => {
  it(`keeps source files under ${MAX_LINES} lines`, () => {
    const offenders = files
      .filter(({ text }) => text.split("\n").length > MAX_LINES + 1)
      .map(({ file }) => file);
    expectRatchet("long-files", offenders, OWNERS);
  });

  it("formats percentages in one place", () => {
    const offenders = files
      .filter(({ file }) => file !== "src/lib/format.ts")
      .filter(({ text }) => /function (format)?[Pp]ercent\w*\(|const formatPercent\b/.test(text))
      .map(({ file }) => file);
    expectRatchet("local-percent-formatters", offenders, OWNERS);
  });
});

describe("Repository hygiene", () => {
  const tracked = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
    .split("\0")
    .filter(Boolean)
    // A file deleted but not yet staged is still listed.
    .filter((file) => existsSync(file));

  it("tracks no data directory, env file or database", () => {
    const offenders = tracked.filter((file) =>
      /^data[^/]*\/|(^|\/)\.env(?!\.example)|\.(db|sqlite)$|session-secret|keyring\.json/.test(
        file,
      ),
    );
    expect(offenders).toEqual([]);
  });

  it("holds no private keys or provider tokens", () => {
    const SECRET =
      /-----BEGIN [A-Z ]*PRIVATE KEY-----|\bAKIA[0-9A-Z]{16}\b|\bghp_[A-Za-z0-9]{36}\b|\bsk-[A-Za-z0-9_-]{32,}\b/;
    const offenders = tracked
      .filter((file) => /\.(ts|tsx|js|mjs|json|ya?ml|md|sh|toml)$/.test(file))
      .filter((file) => file !== "pnpm-lock.yaml" && file !== "src/test/layers.test.ts")
      .filter((file) => SECRET.test(readFileSync(file, "utf8")));
    expect(offenders).toEqual([]);
  });

  it("keeps passwords out of the end-to-end tests", () => {
    const offenders = tracked
      .filter((file) => file.startsWith("e2e/") && file.endsWith(".ts"))
      .filter((file) =>
        /(password|passphrase)\w*\s*[:=]\s*["'`][^"'`]{6,}/i.test(readFileSync(file, "utf8")),
      );
    expect(offenders).toEqual([]);
  });
});
