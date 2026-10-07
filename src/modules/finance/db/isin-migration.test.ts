// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";
import Database from "better-sqlite3-multiple-ciphers";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { setTestDefaultDatabase } from "@/modules/core/db/client";
import { getMigrationsDir } from "@/modules/core/env/paths";

afterEach(() => {
  setTestDefaultDatabase(null);
});

describe("migration 0034: isin column", () => {
  it("adds a nullable isin column to finance_investment_holdings", () => {
    const connection = new Database(":memory:");
    connection.pragma("foreign_keys = ON");
    const db = setTestDefaultDatabase(connection)!;
    migrate(db, { migrationsFolder: getMigrationsDir() });

    const columns = connection.prepare("PRAGMA table_info(finance_investment_holdings)").all() as {
      name: string;
      notnull: number;
    }[];

    const isinCol = columns.find((c) => c.name === "isin");
    expect(isinCol).toBeDefined();
    expect(isinCol!.notnull).toBe(0);
  });

  it("defaults to null for existing holdings", () => {
    const connection = new Database(":memory:");
    connection.pragma("foreign_keys = ON");
    const db = setTestDefaultDatabase(connection)!;
    migrate(db, { migrationsFolder: getMigrationsDir() });

    connection
      .prepare(
        `INSERT INTO finance_investment_holdings (type, name, currency, liquidity)
         VALUES ('equity', 'ITC', 'INR', 'liquid')`,
      )
      .run();

    const row = connection
      .prepare("SELECT isin FROM finance_investment_holdings WHERE name = 'ITC'")
      .get() as { isin: string | null };

    expect(row.isin).toBeNull();
  });

  it("stores and retrieves a valid ISIN", () => {
    const connection = new Database(":memory:");
    connection.pragma("foreign_keys = ON");
    const db = setTestDefaultDatabase(connection)!;
    migrate(db, { migrationsFolder: getMigrationsDir() });

    connection
      .prepare(
        `INSERT INTO finance_investment_holdings (type, name, currency, liquidity, isin)
         VALUES ('equity', 'ITC', 'INR', 'liquid', 'INE154A01025')`,
      )
      .run();

    const row = connection
      .prepare("SELECT isin FROM finance_investment_holdings WHERE name = 'ITC'")
      .get() as { isin: string | null };

    expect(row.isin).toBe("INE154A01025");
  });
});
