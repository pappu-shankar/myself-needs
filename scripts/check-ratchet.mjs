#!/usr/bin/env node
// Debt ratchet (F-47/F-48): the number of lint suppressions and of grandfathered
// long files may only go down. Limits live in scripts/ratchet.json.
//   node scripts/check-ratchet.mjs           fail when a count exceeds its limit
//   node scripts/check-ratchet.mjs --update  lower the limits to the current counts
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const ratchetPath = join(root, "scripts", "ratchet.json");

const suppressions = JSON.parse(readFileSync(join(root, "eslint-suppressions.json"), "utf8"));
let suppressionCount = 0;
for (const rules of Object.values(suppressions))
  for (const entry of Object.values(rules)) suppressionCount += entry.count ?? 1;

const dir = join(root, "src", "test", "baselines", "long-files");
let longFiles = 0;
for (const f of readdirSync(dir).filter((n) => n.endsWith(".json"))) {
  const v = JSON.parse(readFileSync(join(dir, f), "utf8"));
  longFiles += Array.isArray(v) ? v.length : Object.keys(v).length;
}

const current = { eslintSuppressions: suppressionCount, longFiles };

if (process.argv.includes("--update")) {
  let existing = {};
  try {
    existing = JSON.parse(readFileSync(ratchetPath, "utf8"));
  } catch {}
  const next = Object.fromEntries(
    Object.entries(current).map(([k, v]) => [
      k,
      existing[k] === undefined ? v : Math.min(existing[k], v),
    ]),
  );
  writeFileSync(ratchetPath, JSON.stringify(next, null, 2) + "\n");
  console.log("ratchet.json:", next);
  process.exit(0);
}

const limits = JSON.parse(readFileSync(ratchetPath, "utf8"));
let failed = false;
for (const [key, value] of Object.entries(current)) {
  const limit = limits[key];
  const status = value > limit ? "OVER" : value < limit ? "below (lower the ratchet)" : "ok";
  console.log(`${key}: ${value} / limit ${limit} ${status}`);
  if (value > limit) failed = true;
}
if (failed) {
  console.error("\nDebt grew. Fix the new suppressions or long files instead of recording them.");
  process.exit(1);
}
