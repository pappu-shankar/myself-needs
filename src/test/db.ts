import Database from "better-sqlite3-multiple-ciphers";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { setTestDefaultDatabase } from "@/modules/core/db/client";
import { getMigrationsDir } from "@/modules/core/env/paths";

let current: Database.Database | null = null;

/**
 * How many statements `work` prepares. A budget test runs it against few and
 * many rows and expects the same number, which is what rules out N+1 queries.
 */
export function countQueries(work: () => unknown): number {
  const connection = current!;
  const prepare = connection.prepare;
  let count = 0;
  connection.prepare = function (this: Database.Database, source: string) {
    count++;
    return prepare.call(this, source);
  } as typeof prepare;
  try {
    work();
  } finally {
    connection.prepare = prepare;
  }
  return count;
}

/** Points `getDb()` (outside any request scope) at a fresh in-memory database with
 * all migrations applied — call in `beforeEach`. */
export function setupTestDb(): void {
  const connection = new Database(":memory:");
  connection.pragma("foreign_keys = ON");
  current = connection;
  const db = setTestDefaultDatabase(connection)!;
  migrate(db, { migrationsFolder: getMigrationsDir() });
}

/** Call in `afterEach` to release the in-memory database. */
export function teardownTestDb(): void {
  setTestDefaultDatabase(null);
}
