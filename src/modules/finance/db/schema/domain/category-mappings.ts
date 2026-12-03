import { sqliteTable, text, integer, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { categories } from "./categories";

/**
 * Learned payee-to-category mappings for auto-categorization during import.
 * Each distinct normalized payee string maps to exactly one category; the
 * `hitCount` grows every time the mapping is confirmed or reused.
 */
export const categoryMappings = sqliteTable(
  "finance_category_mappings",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    normalizedPayee: text("normalized_payee").notNull(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id),
    hitCount: integer("hit_count").notNull().default(1),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(current_timestamp)`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(current_timestamp)`),
  },
  (table) => [uniqueIndex("finance_category_mappings_payee_idx").on(table.normalizedPayee)],
);
