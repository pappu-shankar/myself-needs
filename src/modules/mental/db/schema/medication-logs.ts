import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { medications } from "./medications";

/** One row per dose actually taken. */
export const medicationLogs = sqliteTable(
  "mental_medication_logs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    medicationId: integer("medication_id")
      .notNull()
      .references(() => medications.id),
    date: text("date").notNull(),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(current_timestamp)`),
  },
  (table) => [
    index("mental_medication_logs_medication_date_idx").on(table.medicationId, table.date),
  ],
);
