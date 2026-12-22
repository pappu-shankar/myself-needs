// @vitest-environment node
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * A Server Action called from client code rejects when the connection drops,
 * and a rejection inside a transition replaces the page with the error screen.
 * So client code reaches an action only through something that catches that:
 * `useSafeActionState` (forms), `useRunAction` / `callAction` (buttons and
 * sequences), `useOptimisticAction` (instant updates), or a `ConfirmDialog`'s
 * `onConfirm` (the dialog catches it). See docs/rules/coding.md.
 *
 * The check is textual: every use of a name imported from an action file must
 * sit inside one of those calls, or be a JSX prop (a `<form action>` or a
 * component that is handed the action).
 */

const SRC = path.join(process.cwd(), "src");

/** Calls whose arguments may use an action. `run` covers `useRunAction`'s
 * `run` and the gym set hook's own catching `run`. */
const SAFE_CALLEES = new Set([
  "callAction",
  "run",
  "useSafeActionState",
  "useOptimisticAction",
  "runRecordAction",
  // House forms: hands the pair to useSafeActionState.
  "useRecordForm",
]);

/** Words before a `(` that isn't a call. */
const KEYWORDS = new Set([
  "return",
  "if",
  "while",
  "for",
  "switch",
  "await",
  "typeof",
  "void",
  "in",
  "of",
]);

/** Props whose component catches a lost connection itself. */
const SAFE_PROPS = new Set(["onConfirm"]);

/**
 * Files still calling an action directly, with the reason. Entries for files
 * that no longer exist or no longer offend are harmless, so another branch
 * fixing one doesn't break this test.
 */
const ALLOWED: Record<string, string> = {
  // Handed to TodaysMedicationsList, which runs it through useOptimisticAction.
  "src/app/(protected)/health/todays-medications.tsx": "consumed by useOptimisticAction",
  "src/app/(protected)/mental/todays-medications.tsx": "consumed by useOptimisticAction",
  // Reads started from an effect, not a transition, each with a rejection handler.
  "src/app/(protected)/search-palette.tsx": "read in an effect; rejection handled",
  "src/app/(protected)/quick-capture/quick-capture-panel.tsx":
    "read in an effect; rejection handled",
  // Owned by other work streams at the time of F-22; tracked there.
  "src/app/(protected)/finance/import/use-statement-import.ts": "finance (F-22 follow-up)",
  "src/app/(protected)/finance/investments/holdings/broker-holdings-import.tsx":
    "finance (F-22 follow-up)",
  "src/app/(protected)/settings/avatar-uploader.tsx": "settings (F-22 follow-up)",
  "src/app/(protected)/settings/devices/device-list.tsx": "settings (F-22 follow-up)",
  "src/app/(protected)/settings/security/alert-list.tsx": "settings (F-22 follow-up)",
};

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

function isClient(text: string): boolean {
  return /^(\s*(\/\/[^\n]*|\/\*[\s\S]*?\*\/))*\s*["']use client["']/.test(text);
}

/** `@/modules/x/actions/y`, `@/modules/core/auth/actions`, `./search-action`, `…/admin-actions`. */
const ACTION_PATH = /(^|\/)([\w-]*-)?actions?(\/[\w/-]+)?$/;

function importedActions(text: string): string[] {
  const names: string[] = [];
  for (const match of text.matchAll(/import\s+\{([^}]*)\}\s+from\s+["']([^"']+)["']/g)) {
    // `@/lib/call-action`, `./use-run-action`… are the helpers, not actions.
    if (
      !ACTION_PATH.test(match[2]) ||
      /(^|\/)(call-action|use-[\w-]+)$|^@\/components\//.test(match[2])
    )
      continue;
    for (const part of match[1].split(",")) {
      const name = part.trim();
      if (!name || name.startsWith("type ")) continue;
      const local = name.split(/\s+as\s+/).pop()!;
      // Only functions: types and constants (`initialState`) are capitalised or not *Action.
      if (/Action$/.test(local)) names.push(local);
    }
  }
  return names;
}

/**
 * True when the use at `index` is safe. A call (`saveAction(…)`) must sit
 * somewhere inside a safe call or prop. A bare reference is safe unless it is
 * handed straight to some other function (`helper(saveAction)`), which could
 * call it unguarded; assigning it (`const action = edit ? a : b`) or passing it
 * as a JSX prop (`<form action={a}>`) is fine.
 */
function isSafeUse(text: string, index: number, name: string): boolean {
  const isCall = /^\s*\(/.test(text.slice(index + name.length));
  let parens = 0;
  let braces = 0;
  for (let i = index - 1; i >= 0; i--) {
    const c = text[i];
    if (c === ")") parens++;
    else if (c === "}") braces++;
    else if (c === "(") {
      if (parens > 0) {
        parens--;
        continue;
      }
      const match = /([\w$]+)\s*(?:<[^()]*>)?\s*$/.exec(text.slice(Math.max(0, i - 80), i));
      const callee = match && !KEYWORDS.has(match[1]) ? match[1] : null;
      if (callee && SAFE_CALLEES.has(callee)) return true;
      // The innermost call a bare reference is handed to decides.
      if (!isCall && callee) return false;
    } else if (c === "{") {
      if (braces > 0) {
        braces--;
        continue;
      }
      const prop = /([\w$]+)=\s*$/.exec(text.slice(Math.max(0, i - 80), i));
      if (prop && (SAFE_PROPS.has(prop[1]) || !isCall)) return true;
    }
  }
  return !isCall;
}

function unsafeUses(text: string): string[] {
  const body = text.replace(/^import[^;]*;$/gm, (line) => line.replace(/[^\n]/g, " "));
  const found: string[] = [];
  for (const name of importedActions(text)) {
    for (const match of body.matchAll(new RegExp(`\\b${name}\\b`, "g"))) {
      if (!isSafeUse(body, match.index, name)) {
        const line = body.slice(0, match.index).split("\n").length;
        found.push(`${name} (line ${line})`);
      }
    }
  }
  return found;
}

describe("client code survives a dropped connection", () => {
  it("never calls a Server Action outside the catching helpers", () => {
    const offenders: string[] = [];
    for (const full of walk(SRC)) {
      if (!/\.(ts|tsx)$/.test(full) || /\.(test|stories)\.tsx?$/.test(full)) continue;
      const file = path.relative(process.cwd(), full);
      if (file in ALLOWED) continue;
      const text = readFileSync(full, "utf8");
      if (!isClient(text)) continue;
      for (const use of unsafeUses(text)) offenders.push(`${file}: ${use}`);
    }
    expect(offenders).toEqual([]);
  });

  it("catches the shapes it is meant to", () => {
    const head = `"use client";\nimport { saveAction } from "@/modules/x/actions/y";\n`;
    expect(unsafeUses(`${head}startTransition(async () => { await saveAction({}); });`)).toEqual([
      "saveAction (line 3)",
    ]);
    expect(unsafeUses(`${head}void saveAction({}).then(() => {});`)).toHaveLength(1);
    expect(unsafeUses(`${head}helper(saveAction, "a");`)).toHaveLength(1);
    expect(unsafeUses(`${head}run(() => saveAction({}), () => go());`)).toEqual([]);
    expect(unsafeUses(`${head}const r = await callAction(() => saveAction({ a: 1 }));`)).toEqual(
      [],
    );
    expect(unsafeUses(`${head}useSafeActionState(saveAction, initial);`)).toEqual([]);
    expect(
      unsafeUses(`${head}<Dialog onConfirm={async () => { await saveAction({}); }} />`),
    ).toEqual([]);
    expect(unsafeUses(`${head}<form action={saveAction}>`)).toEqual([]);
    expect(unsafeUses(`${head}<Button onClick={() => saveAction({})} />`)).toHaveLength(1);
  });
});
