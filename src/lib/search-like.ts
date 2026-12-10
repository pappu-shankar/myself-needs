import { sql, type AnyColumn, type SQL } from "drizzle-orm";

/** Max results the search palette shows per record type. */
export const SEARCH_RESULT_LIMIT = 8;

/**
 * Case-insensitive substring match (SQLite LIKE ignores ASCII case). `%`, `_`
 * and `\` in the user's text are escaped so they match literally.
 */
export function containsText(column: AnyColumn, query: string): SQL {
  const escaped = query.replace(/[\\%_]/g, (c) => `\\${c}`);
  return sql`${column} LIKE ${`%${escaped}%`} ESCAPE '\\'`;
}
