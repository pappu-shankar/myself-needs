import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect } from "vitest";

/**
 * Adopting a rule without fixing everything at once. Existing offenders are
 * listed under `baselines/<rule>/<owner>.json`; a new offender fails, and so
 * does a listed one that has been fixed, so the lists can only shrink.
 *
 * Regenerate after fixing offenders: `UPDATE_BASELINES=1 pnpm test architecture`.
 */
const BASELINES = path.join(process.cwd(), "src/test/baselines");

/** One list per module, so parallel work on two modules never conflicts. */
export function ownerOf(entry: string): string {
  const match = /^src\/(?:modules|app\/\(protected\))\/([^/]+)\//.exec(entry);
  return match ? match[1] : "shared";
}

function readBaseline(rule: string, owner: string): string[] {
  const file = path.join(BASELINES, rule, `${owner}.json`);
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as string[]) : [];
}

export function expectRatchet(rule: string, offenders: string[], owners: string[]): void {
  const found = [...new Set(offenders)].sort();
  const allOwners = [...new Set([...owners, ...found.map(ownerOf)])];

  if (process.env.UPDATE_BASELINES) {
    rmSync(path.join(BASELINES, rule), { recursive: true, force: true });
    for (const owner of allOwners) {
      const entries = found.filter((entry) => ownerOf(entry) === owner);
      if (entries.length === 0) continue;
      mkdirSync(path.join(BASELINES, rule), { recursive: true });
      writeFileSync(
        path.join(BASELINES, rule, `${owner}.json`),
        `${JSON.stringify(entries, null, 2)}\n`,
      );
    }
    return;
  }

  const allowed = allOwners.flatMap((owner) => readBaseline(rule, owner));
  expect(
    found.filter((entry) => !allowed.includes(entry)),
    `new "${rule}" violations`,
  ).toEqual([]);
  expect(
    allowed.filter((entry) => !found.includes(entry)),
    `fixed "${rule}" entries still listed — run UPDATE_BASELINES=1 pnpm test architecture`,
  ).toEqual([]);
}
