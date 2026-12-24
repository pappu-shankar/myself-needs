CREATE TABLE `core_action_replays` (
	`key` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`status` text NOT NULL,
	`request_hash` text NOT NULL,
	`result` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `core_action_replays_created_at_idx` ON `core_action_replays` (`created_at`);