import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { accounts } from "./accounts";
import { institutions } from "./institutions";

/**
 * Tracks each statement or portfolio import run. Every file upload creates one row;
 * its status moves from `pending` (staging) through `committed` or `partial`
 * once the user confirms. See docs/prd/finance/import.md.
 */
export const importBatches = sqliteTable(
  "finance_import_batches",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    accountId: integer("account_id")
      .notNull()
      .references(() => accounts.id),
    fileName: text("file_name").notNull(),
    fileType: text("file_type", { enum: ["csv", "pdf", "xlsx"] }).notNull(),
    institutionId: integer("institution_id").references(() => institutions.id),
    periodStart: text("period_start"),
    periodEnd: text("period_end"),
    parserUsed: text("parser_used"),
    totalRows: integer("total_rows").notNull().default(0),
    committedRows: integer("committed_rows").notNull().default(0),
    skippedRows: integer("skipped_rows").notNull().default(0),
    duplicateRows: integer("duplicate_rows").notNull().default(0),
    status: text("status", {
      enum: ["pending", "committed", "partial"],
    })
      .notNull()
      .default("pending"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(current_timestamp)`),
  },
  (table) => [
    index("finance_import_batches_account_idx").on(table.accountId),
    index("finance_import_batches_status_idx").on(table.status),
  ],
);
