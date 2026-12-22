import { sql } from "drizzle-orm";
import { getDb } from "@/modules/core/db/client";

/**
 * Creates `core_action_replays` in the current database when it isn't there
 * yet. The table's schema is in src/modules/core/db/schema/action-replays.ts;
 * until its migration is generated, tests that exercise replays create it with
 * the SQL drizzle-kit produces for that schema. A no-op once the migration
 * exists.
 */
export function ensureActionReplaysTable(): void {
  getDb().run(
    sql.raw(`CREATE TABLE IF NOT EXISTS \`core_action_replays\` (
	\`key\` text PRIMARY KEY NOT NULL,
	\`user_id\` text NOT NULL,
	\`status\` text NOT NULL,
	\`request_hash\` text NOT NULL,
	\`result\` text,
	\`created_at\` integer NOT NULL
)`),
  );
  getDb().run(
    sql.raw(
      "CREATE INDEX IF NOT EXISTS `core_action_replays_created_at_idx` ON `core_action_replays` (`created_at`)",
    ),
  );
}
