// @vitest-environment node
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Documentation is checked like code. These checks cannot tell whether a
 * sentence is true; they catch the drift that is mechanical: a link to a file
 * that moved, a path that no longer exists, a script that was renamed, a
 * roadmap file nobody listed.
 */

const ROOT = process.cwd();
const tracked = execFileSync(
  "git",
  ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
  {
    encoding: "utf8",
  },
)
  .split("\0")
  .filter((file) => file && existsSync(path.join(ROOT, file)));

const markdown = tracked.filter((file) => file.endsWith(".md"));

/**
 * Living documents: they describe how things are now. PRDs and the per-phase
 * roadmap files are dated records of what was planned and built, so old paths
 * in them are history, not drift. Skill files are checked separately.
 */
const LIVING = markdown.filter(
  (file) =>
    !file.startsWith("docs/prd/") &&
    !/^docs\/roadmap\/phase-/.test(file) &&
    !file.startsWith("docs/content/") &&
    !file.startsWith(".claude/") &&
    file !== "THIRD_PARTY_NOTICES.md" &&
    file !== "docs/process/session-log.md",
);

function read(file: string): string {
  return readFileSync(path.join(ROOT, file), "utf8");
}

/** Text outside fenced code blocks, where examples and placeholders live. */
function prose(text: string): string {
  return text.replace(/```[\s\S]*?```/g, "");
}

describe("documentation links", () => {
  it("every relative markdown link points at a file that exists", () => {
    const broken: string[] = [];
    for (const file of markdown.filter((f) => !f.startsWith("docs/content/"))) {
      for (const match of prose(read(file)).matchAll(/\]\(((?:[^()\s]|\([^()\s]*\))+)\)/g)) {
        const target = match[1];
        if (/^(https?:|mailto:|#)/.test(target)) continue;
        const withoutAnchor = target.split("#")[0];
        if (!withoutAnchor) continue;
        const resolved = path.join(path.dirname(file), decodeURIComponent(withoutAnchor));
        if (!existsSync(path.join(ROOT, resolved))) broken.push(`${file} -> ${target}`);
      }
    }
    expect(broken).toEqual([]);
  });
});

describe("documentation paths", () => {
  it("source paths named in living documents exist", () => {
    const missing: string[] = [];
    const PATH = /`((?:src|e2e|scripts|drizzle|docs)\/[A-Za-z0-9_.\-/()[\]]+)`/g;
    for (const file of LIVING) {
      for (const match of prose(read(file)).matchAll(PATH)) {
        const cited = match[1].replace(/[.,;:]+$/, "");
        // Placeholders and patterns stand for many files.
        if (/[<>*{}]|\.\.\./.test(cited)) continue;
        if (!existsSync(path.join(ROOT, cited.replace(/\/$/, ""))))
          missing.push(`${file}: ${cited}`);
      }
    }
    expect(missing).toEqual([]);
  });
});

describe("documented commands", () => {
  const scripts = new Set(
    Object.keys((JSON.parse(read("package.json")) as { scripts: Record<string, string> }).scripts),
  );
  // pnpm's own commands, which are not package scripts.
  const BUILT_IN = new Set([
    "add",
    "audit",
    "dlx",
    "exec",
    "install",
    "i",
    "remove",
    "rm",
    "run",
    "up",
    "update",
    "why",
    "list",
    "ls",
    "store",
    "approve-builds",
    "peers",
    "view",
    "info",
    "outdated",
    "prune",
    "rebuild",
    "-v",
    "--version",
    "-C",
    "--filter",
    "-r",
    "--recursive",
    "env",
    "self-update",
    "setup",
  ]);

  it("every `pnpm <script>` in a living document is a real script or a pnpm command", () => {
    const unknown: string[] = [];
    for (const file of LIVING) {
      for (const match of prose(read(file)).matchAll(/`pnpm ([a-z][a-z0-9:-]*)/g)) {
        const name = match[1];
        if (!scripts.has(name) && !BUILT_IN.has(name)) unknown.push(`${file}: pnpm ${name}`);
      }
    }
    expect(unknown).toEqual([]);
  });
});

describe("roadmap", () => {
  it("lists every roadmap file", () => {
    const roadmap = read("ROADMAP.md");
    const unlisted = readdirSync(path.join(ROOT, "docs/roadmap"))
      .filter((name) => name.endsWith(".md"))
      .filter((name) => !roadmap.includes(`docs/roadmap/${name}`));
    expect(unlisted).toEqual([]);
  });

  it("gives every phase file its own number", () => {
    const numbers = readdirSync(path.join(ROOT, "docs/roadmap"))
      .map((name) => /^phase-(\d+)-/.exec(name)?.[1])
      .filter(Boolean);
    expect(numbers.filter((n, i) => numbers.indexOf(n) !== i)).toEqual([]);
  });
});

describe("project skills", () => {
  const dir = path.join(ROOT, ".claude/skills");
  const skills = readdirSync(dir).filter((name) => lstatSync(path.join(dir, name)).isDirectory());

  it("has at least the five core skills", () => {
    expect(skills).toEqual(expect.arrayContaining(["feature", "status", "ui", "audit", "wrap"]));
  });

  it.each(skills)("%s has a name that matches its folder and a description", (skill) => {
    const text = read(`.claude/skills/${skill}/SKILL.md`);
    const front = /^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? "";
    expect(front).toMatch(new RegExp(`^name: ${skill}$`, "m"));
    expect(front).toMatch(/^description: .{40,}/m);
  });

  it("is served to other agents from one place", () => {
    expect(lstatSync(path.join(ROOT, ".agents/skills")).isSymbolicLink()).toBe(true);
    expect(existsSync(path.join(ROOT, ".agents/skills/feature/SKILL.md"))).toBe(true);
  });

  it("only cites files that exist", () => {
    const missing: string[] = [];
    for (const skill of skills) {
      const file = `.claude/skills/${skill}/SKILL.md`;
      for (const match of read(file).matchAll(/`((?:src|e2e|docs)\/[A-Za-z0-9_.\-/()[\]]+)`/g)) {
        const cited = match[1];
        if (/[<>*{}]/.test(cited)) continue;
        if (!existsSync(path.join(ROOT, cited.replace(/\/$/, ""))))
          missing.push(`${skill}: ${cited}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
