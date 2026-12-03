// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3-multiple-ciphers";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { generateSQLiteDrizzleJson, generateSQLiteMigration } from "drizzle-kit/api";
import { afterEach, describe, expect, it } from "vitest";
import os from "node:os";

const MIGRATIONS = path.resolve(__dirname, "../../drizzle");

interface JournalEntry {
  idx: number;
  when: number;
  tag: string;
}

const journal = JSON.parse(
  fs.readFileSync(path.join(MIGRATIONS, "meta/_journal.json"), "utf8"),
) as { entries: JournalEntry[] };

const schemaModules = import.meta.glob(
  ["../modules/*/db/schema.ts", "../modules/*/db/schema/**/*.ts", "!**/*.test.ts"],
  { eager: true },
);

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

/** A migrations folder that stops after `lastIdx`, to stand in for an older vault. */
function migrationsUpTo(lastIdx: number): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "migrations-"));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, "meta"));
  const entries = journal.entries.filter((entry) => entry.idx <= lastIdx);
  for (const entry of entries) {
    fs.copyFileSync(path.join(MIGRATIONS, `${entry.tag}.sql`), path.join(dir, `${entry.tag}.sql`));
  }
  fs.writeFileSync(path.join(dir, "meta/_journal.json"), JSON.stringify({ ...journal, entries }));
  return dir;
}

describe("migrations", () => {
  it("has a snapshot that matches the schema, so db:generate has nothing to add", async () => {
    const latest = fs
      .readdirSync(path.join(MIGRATIONS, "meta"))
      .filter((name) => name.endsWith("_snapshot.json"))
      .sort()
      .at(-1)!;
    expect(latest.slice(0, 4)).toBe(journal.entries.at(-1)!.tag.slice(0, 4));

    const previous = JSON.parse(fs.readFileSync(path.join(MIGRATIONS, "meta", latest), "utf8"));
    // Keyed by file too: two modules may export the same name (e.g. `goals`).
    const exports = Object.fromEntries(
      Object.entries(schemaModules).flatMap(([file, module]) =>
        Object.entries(module as object).map(([name, value]) => [`${file}#${name}`, value]),
      ),
    );
    const current = await generateSQLiteDrizzleJson(exports, previous.id);

    expect(await generateSQLiteMigration(previous, current)).toEqual([]);
  });

  // drizzle's migrator only applies entries newer than the last applied `when`.
  it("lists journal entries in strictly increasing order", () => {
    for (let i = 1; i < journal.entries.length; i++) {
      expect(journal.entries[i].when).toBeGreaterThan(journal.entries[i - 1].when);
      expect(journal.entries[i].idx).toBe(journal.entries[i - 1].idx + 1);
    }
  });

  it("upgrades a vault left at 0034 without losing rows", () => {
    const connection = new Database(":memory:");
    const db = drizzle(connection);
    migrate(db, { migrationsFolder: migrationsUpTo(34) });
    connection.prepare("INSERT INTO finance_insights_settings (id) VALUES (1)").run();

    migrate(db, { migrationsFolder: MIGRATIONS });

    expect(connection.prepare("SELECT * FROM finance_insights_settings").get()).toMatchObject({
      id: 1,
      goal_drift_percent: 20,
      concentration_percent: 50,
      stale_fx_rate_days: 30,
    });
    expect(connection.pragma("foreign_key_check")).toEqual([]);
    connection.close();
  });
});
