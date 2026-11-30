import { sqliteTable, text, integer, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { institutions } from "./institutions";

/**
 * Remembered CSV column layouts per institution or header signature. When a CSV
 * is uploaded whose sorted-header hash matches an existing row, the stored
 * mapping is applied automatically instead of asking the user to re-map columns.
 */
export const columnMappings = sqliteTable(
  "finance_column_mappings",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    headerSignature: text("header_signature").notNull(),
    institutionId: integer("institution_id").references(() => institutions.id),
    mapping: text("mapping").notNull(),
    dateFormat: text("date_format"),
    label: text("label"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(current_timestamp)`),
  },
  (table) => [uniqueIndex("finance_column_mappings_sig_idx").on(table.headerSignature)],
);
