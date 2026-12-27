import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/**
 * One row per create-form submission that carried an idempotency key (F-23),
 * so a retry after a lost response returns the first result instead of saving
 * a second record. Lives in each vault (a space's saves in the space's vault).
 * Rows are pruned on write after 24 hours; see
 * src/modules/core/action/replay-store.ts.
 *
 * - `status`: `pending` while the first submission runs (a retry that arrives
 *   meanwhile is told to wait), `done` once it succeeded. Failures delete the
 *   row, so a corrected resubmit runs again.
 * - `request_hash`: SHA-256 of the submitted fields, so a retry with edited
 *   values is told the first version was saved rather than shown "saved".
 * - `result`: the successful `ActionState` as JSON, set when `done`.
 * - `created_at`: milliseconds since the epoch.
 */
export const actionReplays = sqliteTable(
  "core_action_replays",
  {
    key: text("key").primaryKey(),
    userId: text("user_id").notNull(),
    status: text("status", { enum: ["pending", "done"] }).notNull(),
    requestHash: text("request_hash").notNull(),
    result: text("result"),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [index("core_action_replays_created_at_idx").on(table.createdAt)],
);
