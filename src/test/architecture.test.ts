// @vitest-environment node
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Structural rules from AGENTS.md / docs/architecture, enforced so they can't
 * silently regress. Each failure message names the file to fix.
 */

const SRC = path.join(process.cwd(), "src");
const MODULES = readdirSync(path.join(SRC, "modules")).filter((name) =>
  statSync(path.join(SRC, "modules", name)).isDirectory(),
);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const sourceFiles = walk(SRC)
  .filter(
    (file) =>
      /\.(ts|tsx)$/.test(file) && !/\.(test|stories)\.tsx?$/.test(file) && !file.endsWith(".d.ts"),
  )
  .map((file) => ({ file: path.relative(process.cwd(), file), text: readFileSync(file, "utf8") }));

/**
 * Like `sourceFiles` but *including* tests. The UTC-date trap bites a fixture
 * just as hard as production code, and a test that derives "today" in UTC only
 * fails between midnight and the local UTC offset — a 5.5-hour window in IST,
 * which is how five of them sat broken without anyone noticing.
 */
const dateScanFiles = walk(SRC)
  .filter((file) => /\.(ts|tsx)$/.test(file) && !file.endsWith(".d.ts"))
  .map((file) => ({ file: path.relative(process.cwd(), file), text: readFileSync(file, "utf8") }));

function startsWithDirective(text: string, directive: string): boolean {
  const firstStatement = text.replace(/^(\s*(\/\/[^\n]*|\/\*[\s\S]*?\*\/))*\s*/, "");
  return firstStatement.startsWith(`"${directive}"`) || firstStatement.startsWith(`'${directive}'`);
}

function importsOf(text: string): string[] {
  return [...text.matchAll(/(?:import|export)\s[^;]*?from\s+["']([^"']+)["']/g)].map((m) => m[1]);
}

/** The sign-in/sign-up/sign-out actions are the only public Server Actions —
 * they are how a session starts. */
const PUBLIC_ACTION_FILES = new Set(["src/modules/core/auth/actions.ts"]);

/** A hand-written action body must run inside the user's request scope —
 * `withUser` (or, for the auth/admin files, the action-level guards). A bare
 * `requireUser()` binds a render scope only, which `getDb()` can't see here. */
const GUARD_CALL = /await\s+(requireUserForAction|requireAdminForAction|withUser)\(/;

/** Top-level `export async function name(` bodies, each up to the next top-level export. */
function exportedFunctions(text: string): { name: string; body: string }[] {
  return [...text.matchAll(/^export\s+(?:default\s+)?(?:async\s+)?function\s+(\w+)/gm)].map(
    (match) => {
      const start = match.index ?? 0;
      const nextExport = text.indexOf("\nexport ", start + match[0].length);
      return { name: match[1], body: text.slice(start, nextExport < 0 ? text.length : nextExport) };
    },
  );
}

describe("Server Actions", () => {
  const actionFiles = sourceFiles.filter(
    ({ file, text }) => startsWithDirective(text, "use server") && !PUBLIC_ACTION_FILES.has(file),
  );

  it("run every exported action inside the user's scope (define*Action or withUser)", () => {
    const offenders: string[] = [];
    for (const { file, text } of actionFiles) {
      for (const { name, body } of exportedFunctions(text)) {
        if (!GUARD_CALL.test(body)) {
          offenders.push(`${file}: ${name} is neither define*Action nor wrapped in withUser`);
        }
      }
      for (const match of text.matchAll(/^export\s+const\s+(\w+)\s*=\s*([\s\S]{0,40})/gm)) {
        if (/^(defineFormAction|defineAction|defineAdminAction)\s*\(/.test(match[2].trimStart())) {
          continue;
        }
        const start = match.index ?? 0;
        const nextExport = text.indexOf("\nexport ", start + match[0].length);
        const body = text.slice(start, nextExport < 0 ? text.length : nextExport);
        if (!GUARD_CALL.test(body)) {
          offenders.push(`${file}: ${match[1]} is neither define*Action nor wrapped in withUser`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});

describe("Admin code", () => {
  // Admins manage accounts; they must never be able to read anyone's vault.
  it("never touches vault connections (no getDb/openVault in admin files)", () => {
    const offenders = sourceFiles
      .filter(({ file }) => /^src\/modules\/core\/auth\/admin-[^/]+\.ts$/.test(file))
      .filter(({ text }) => /\b(getDb|openVault|runWithScope|setTestDefaultDatabase)\b/.test(text))
      .map(({ file }) => file);
    expect(offenders).toEqual([]);
  });
});

describe("Request scope", () => {
  it("never uses AsyncLocalStorage.enterWith", () => {
    const offenders = sourceFiles
      .filter(({ text }) => /\.enterWith\s*\(/.test(text))
      .map(({ file }) => file);
    expect(offenders).toEqual([]);
  });
});

describe("Session checks", () => {
  const protectedPages = sourceFiles.filter(
    ({ file }) => file.startsWith("src/app/(protected)/") && /\/(page|layout)\.tsx$/.test(file),
  );

  it("run at the top of every protected page and layout", () => {
    const offenders = protectedPages
      .filter(({ text }) => !/await (requireUser|requireAdmin)\(/.test(text))
      .map(({ file }) => file);
    expect(offenders).toEqual([]);
  });

  // generateMetadata can run before (or without) the page body, so one that
  // reads data must bind the scope itself.
  it("run first in every generateMetadata that calls into a module", () => {
    const offenders: string[] = [];
    for (const { file, text } of protectedPages) {
      const moduleImports = [
        ...text.matchAll(/import\s+\{([^}]*)\}\s+from\s+["']@\/modules\/(?!core\/)[^"']+["']/g),
      ].flatMap((m) =>
        m[1]
          .split(",")
          .map((name) => name.trim())
          .filter((name) => name && !name.startsWith("type "))
          .map((name) =>
            name
              .split(/\s+as\s+/)
              .pop()!
              .trim(),
          ),
      );
      for (const { name, body } of exportedFunctions(text)) {
        if (name !== "generateMetadata") continue;
        const callsModule = moduleImports.some((fn) => new RegExp(`\\b${fn}\\(`).test(body));
        if (!callsModule) continue;
        const guard = body.search(/await requireUser\(/);
        const firstCall = Math.min(
          ...moduleImports
            .map((fn) => body.search(new RegExp(`\\b${fn}\\(`)))
            .filter((index) => index >= 0),
        );
        if (guard < 0 || guard > firstCall) offenders.push(file);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("run in every API route handler, inside the request scope", () => {
    const offenders: string[] = [];
    for (const { file, text } of sourceFiles.filter(
      ({ file }) => file.startsWith("src/app/api/") && file.endsWith("/route.ts"),
    )) {
      for (const { name, body } of exportedFunctions(text)) {
        if (!/^(GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS)$/.test(name)) continue;
        if (!/await withUser\(/.test(body)) offenders.push(`${file}: ${name}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("never use the removed requireUnlocked alias", () => {
    const offenders = sourceFiles
      .filter(({ text }) => /\brequireUnlocked\b/.test(text))
      .map(({ file }) => file);
    expect(offenders).toEqual([]);
  });
});

describe("Import boundaries", () => {
  it("modules never import from each other (only from core)", () => {
    const offenders: string[] = [];
    for (const { file, text } of sourceFiles) {
      const own = /^src\/modules\/([^/]+)\//.exec(file)?.[1];
      if (!own) continue;
      for (const spec of importsOf(text)) {
        const other = /^@\/modules\/([^/]+)/.exec(spec)?.[1];
        if (other && other !== own && other !== "core") offenders.push(`${file} -> ${spec}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("client components never import a module's barrel or its database layer", () => {
    const offenders: string[] = [];
    for (const { file, text } of sourceFiles.filter(({ text }) =>
      startsWithDirective(text, "use client"),
    )) {
      // Judged per statement: one `import type` must not excuse a value import
      // from the same path elsewhere in the file.
      const valueSpecs = [
        ...text.matchAll(/^(?:import|export)\s+(?!type\s)[^;]*?from\s+["']([^"']+)["']/gm),
      ].map((match) => match[1]);
      for (const spec of valueSpecs) {
        const barrel = MODULES.some(
          (m) => spec === `@/modules/${m}` || spec === `@/modules/${m}/index`,
        );
        const dbLayer =
          /^@\/modules\/[^/]+\/db(\/|$)/.test(spec) || spec === "@/modules/core/session/guard";
        if (barrel || dbLayer) offenders.push(`${file} -> ${spec}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});

describe("Dates", () => {
  it("never derive a calendar date from toISOString() (that's the UTC date — use @/lib/dates)", () => {
    // Matches any `.toISOString().slice(0, 8|10)`, not just the inlined
    // `new Date().toISOString()` form — splitting it across a local helper
    // (`isoDate(d)` called with `new Date()`) is the same bug wearing a hat, and
    // is exactly what slipped past the previous version of this rule.
    //
    // Two forms are legitimate and allowed, because they build a date in UTC and
    // read it straight back rather than asking what day it is: `Date.UTC(...)` in
    // the same statement, and parse-then-verify comparisons (`... !== value`).
    const offenders: string[] = [];
    for (const { file, text } of dateScanFiles) {
      if (file === "src/lib/dates.ts") continue;
      // Collapse whitespace so a chain broken across lines is still one statement.
      for (const statement of text.replace(/\s+/g, " ").split(";")) {
        if (!/\.toISOString\(\) ?\.slice\(0, ?(?:8|10)\)/.test(statement)) continue;
        if (/Date\.UTC\(/.test(statement)) continue;
        if (/\.slice\(0, ?(?:8|10)\) ?(?:!==|===)/.test(statement)) continue;
        offenders.push(file);
      }
    }
    expect([...new Set(offenders)]).toEqual([]);
  });
});

describe("Isomorphic health code", () => {
  // engine/ and importers/ run in client components as well as on the server,
  // so they may not reach the database, Next.js or Node — see docs/prd/health/gym.md.
  it("engine/ and importers/ import only their own files, gym-types, engine and @/lib/dates", () => {
    const allowed = (spec: string) =>
      spec.startsWith("./") ||
      spec === "../gym-types" ||
      spec.startsWith("../engine/") ||
      spec === "@/lib/dates" ||
      spec === "@/lib/csv";
    const offenders = sourceFiles
      .filter(({ file }) => /^src\/modules\/health\/(engine|importers)\//.test(file))
      .flatMap(({ file, text }) =>
        importsOf(text)
          .filter((spec) => !allowed(spec))
          .map((spec) => `${file} -> ${spec}`),
      );
    expect(offenders).toEqual([]);
  });
});

/**
 * Three invariants about money, added with the Phase 9 re-model.
 *
 * Each one encodes a bug class that type-checks, which is why review kept
 * missing them. Two of the three were found *by writing these rules* on code
 * that had already been reviewed: a tax action that spread rupee-named fields
 * into a `Partial<>` patch (so every save was silently a no-op), and slab
 * actions passing rupees into positional `number` parameters that wanted paise.
 *
 * See docs/roadmap/phase-9-finance-remodel.md and
 * docs/architecture/data-model.md § Money.
 */
describe("Money", () => {
  /** `src/lib/format.ts` defines the formatters, so it is the one file allowed
   * to handle an amount without a currency beside it. */
  const FORMAT_LIB = "src/lib/format.ts";

  it("never formats a money value without its currency", () => {
    // `formatINR` and `formatAmount` hardcode the rupee symbol and `en-IN`
    // grouping. They were correct when the app was single-currency and are
    // silently wrong for every other currency — `en-IN` plus USD renders
    // $1,23,456.70. `formatMoney({ minor, currency })` replaces them, and
    // takes each currency's exponent and locale from `Intl`.
    const offenders = sourceFiles
      .filter(({ file }) => file !== FORMAT_LIB && !file.endsWith(".test.ts"))
      .filter(({ text }) => /\bformatINR\s*\(/.test(text))
      .map(({ file }) => file);
    expect(offenders).toEqual([]);
  });

  it("has no local re-implementation of a money formatter", () => {
    // Eleven copy-pasted `formatAmount` helpers existed before this phase, each
    // assuming rupees and two decimals. A twelfth would reintroduce the
    // assumption in one view while every other view had dropped it.
    const offenders = sourceFiles
      .filter(({ file }) => file !== FORMAT_LIB)
      .filter(({ text }) =>
        /function\s+format(Amount|Money|INR|Rupees)\b|const\s+format(Amount|Money|INR|Rupees)\s*=/.test(
          text,
        ),
      )
      .map(({ file }) => file);
    expect(offenders).toEqual([]);
  });

  it("never sums a money column in SQL without currency in the GROUP BY", () => {
    // Currency is pinned at the account, so SQL may sum freely *within* a
    // currency. Anything grouping across accounts must return per-currency
    // subtotals and convert in TypeScript — `SUM(amount * rate)` is float
    // arithmetic on money, the exact defect integer storage exists to prevent.
    //
    // Scoped to the query layer, because that is the only place raw SQL sums
    // money, and matched per statement so one compliant query in a file does
    // not excuse a non-compliant one.
    const MONEY_SUM =
      /SUM\(\s*-?\s*\$\{[^}]*\.(amountMinor|monthlyLimitMinor|openingBalanceMinor|premiumAmountMinor|sumAssuredMinor|toAmountMinor)\b/;
    const offenders: string[] = [];
    for (const { file, text } of sourceFiles.filter(({ file }) =>
      file.startsWith("src/modules/finance/db/queries/"),
    )) {
      for (const call of text.split(/\breturn getDb\(\)|\bconst \w+ = getDb\(\)|\bgetDb\(\)\n/)) {
        if (!MONEY_SUM.test(call)) continue;
        // Either the statement groups by currency, or it selects it so the
        // caller can, or it is explicitly a single-account sum (where currency
        // is pinned and therefore constant).
        const groupsByCurrency = /\.groupBy\([^)]*\.currency\b|GROUP BY[^;]*currency/i.test(call);
        const perAccount = /GROUP BY account_id|\.groupBy\([^)]*\.accountId\b/.test(call);
        if (!groupsByCurrency && !perAccount) offenders.push(file);
      }
    }
    expect([...new Set(offenders)]).toEqual([]);
  });

  it("gives every exported money aggregate a confidence", () => {
    // Confidence propagates by weakest link plus a mix by value (decision 19).
    // It is an algorithm, not a column, so the only thing that can enforce it
    // is the shape of the return type: an aggregate that cannot state how much
    // of itself rests on estimates is an aggregate nobody can audit.
    //
    // A type is an "aggregate" here if it carries a base-currency total built
    // from more than one contributor — which is exactly what `baseMinor` plus
    // `byCurrency` means.
    const offenders: string[] = [];
    for (const { file, text } of sourceFiles.filter(({ file }) =>
      file.startsWith("src/modules/finance/"),
    )) {
      for (const match of text.matchAll(/export interface (\w+)\s*\{([^}]*)\}/g)) {
        const [, name, body] = match;
        if (!/\bbaseMinor\b/.test(body) || !/\bbyCurrency\b/.test(body)) continue;
        if (!/\bconfidence\b/.test(body)) offenders.push(`${file}: ${name}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});

describe("forms survive a dropped connection", () => {
  it("uses useSafeActionState, never React's useActionState", () => {
    const offenders = sourceFiles
      .filter(({ file }) => !file.endsWith("use-safe-action-state.ts"))
      .filter(({ text }) => /\buseActionState\b(?=\s*[,}(<])/.test(text))
      .map(({ file }) => file);
    expect(offenders).toEqual([]);
  });
});
