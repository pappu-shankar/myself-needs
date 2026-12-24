#!/usr/bin/env node
// Per-route client JS budget (F-52). Run after `next build`.
//   node scripts/check-bundle.mjs            compare against scripts/bundle-budget.json
//   node scripts/check-bundle.mjs --update   rewrite the budget from the current build (+10% headroom)
//
// With Turbopack, `next build` prints no sizes, so we read each route's
// `page_client-reference-manifest.js` (the client chunks the route can load)
// plus the shared root chunks from `build-manifest.json`, and sum their gzip size.
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join, relative } from "node:path";

const root = process.cwd();
const nextDir = join(root, ".next");
const budgetPath = join(root, "scripts", "bundle-budget.json");
const HEADROOM = 1.1;
const update = process.argv.includes("--update");

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (name === "page_client-reference-manifest.js") out.push(p);
  }
  return out;
}

const gzipCache = new Map();
function gzipSize(chunk) {
  // chunk is "/_next/static/chunks/x.js" or "static/chunks/x.js"
  const rel = chunk.replace(/^\/_next\//, "").replace(/^\//, "");
  if (!rel.endsWith(".js")) return 0;
  if (!gzipCache.has(rel)) {
    gzipCache.set(rel, gzipSync(readFileSync(join(nextDir, rel))).length);
  }
  return gzipCache.get(rel);
}

let buildManifest;
try {
  buildManifest = JSON.parse(readFileSync(join(nextDir, "build-manifest.json"), "utf8"));
} catch {
  console.error("No .next build found. Run `pnpm build` first.");
  process.exit(2);
}
const shared = new Set([
  ...(buildManifest.rootMainFiles ?? []),
  ...(buildManifest.polyfillFiles ?? []),
]);

const routes = {};
for (const file of walk(join(nextDir, "server", "app"))) {
  const src = readFileSync(file, "utf8");
  const m = src.match(/__RSC_MANIFEST\["([^"]+)"\]\s*=\s*(\{.*\})\s*;?\s*$/s);
  if (!m) continue;
  const data = JSON.parse(m[2]);
  const chunks = new Set(shared);
  for (const mod of Object.values(data.clientModules ?? {}))
    for (const c of mod.chunks ?? []) chunks.add(c);
  for (const files of Object.values(data.entryJSFiles ?? {})) for (const c of files) chunks.add(c);
  let bytes = 0;
  for (const c of chunks) bytes += gzipSize(c);
  routes[m[1].replace(/\/page$/, "") || "/"] = bytes;
}

if (Object.keys(routes).length === 0) {
  console.error("No client reference manifests found under .next/server/app.");
  process.exit(2);
}

const kb = (n) => (n / 1024).toFixed(1).padStart(8) + " kB";

if (update) {
  const budget = Object.fromEntries(
    Object.entries(routes)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([r, n]) => [r, Math.ceil((n * HEADROOM) / 100) * 100]),
  );
  writeFileSync(
    budgetPath,
    JSON.stringify({ unit: "gzip bytes of client JS", budget }, null, 2) + "\n",
  );
  console.log(`Wrote ${relative(root, budgetPath)} for ${Object.keys(budget).length} routes.`);
  process.exit(0);
}

const { budget } = JSON.parse(readFileSync(budgetPath, "utf8"));
const rows = [];
let failed = false;
for (const [route, bytes] of Object.entries(routes).sort(([a], [b]) => a.localeCompare(b))) {
  const limit = budget[route];
  let status = "ok";
  if (limit === undefined) status = "NEW (no budget; run `pnpm check:bundle --update`)";
  else if (bytes > limit) status = "OVER";
  if (status !== "ok") failed = true;
  rows.push({
    route,
    size: kb(bytes),
    budget: limit === undefined ? "       -" : kb(limit),
    status,
  });
}
for (const route of Object.keys(budget)) {
  if (!(route in routes)) console.warn(`note: budgeted route ${route} is no longer built`);
}
const width = Math.max(5, ...rows.map((r) => r.route.length));
console.log(
  `${"route".padEnd(width)}  ${"gzip JS".padStart(11)}  ${"budget".padStart(11)}  status`,
);
for (const r of rows) console.log(`${r.route.padEnd(width)}  ${r.size}  ${r.budget}  ${r.status}`);
if (failed) {
  console.error(
    "\nBundle budget exceeded. Trim the route, or raise scripts/bundle-budget.json deliberately.",
  );
  process.exit(1);
}
console.log("\nAll routes are within budget.");
