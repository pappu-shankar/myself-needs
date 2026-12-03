CREATE TABLE `finance_import_batches` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`account_id` integer NOT NULL,
	`file_name` text NOT NULL,
	`file_type` text NOT NULL,
	`institution_id` integer,
	`period_start` text,
	`period_end` text,
	`parser_used` text,
	`total_rows` integer DEFAULT 0 NOT NULL,
	`committed_rows` integer DEFAULT 0 NOT NULL,
	`skipped_rows` integer DEFAULT 0 NOT NULL,
	`duplicate_rows` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`created_at` text DEFAULT (current_timestamp) NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `finance_accounts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`institution_id`) REFERENCES `finance_institutions`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `finance_import_batches_account_idx` ON `finance_import_batches` (`account_id`);--> statement-breakpoint
CREATE INDEX `finance_import_batches_status_idx` ON `finance_import_batches` (`status`);--> statement-breakpoint
CREATE TABLE `finance_category_mappings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`normalized_payee` text NOT NULL,
	`category_id` integer NOT NULL,
	`hit_count` integer DEFAULT 1 NOT NULL,
	`created_at` text DEFAULT (current_timestamp) NOT NULL,
	`updated_at` text DEFAULT (current_timestamp) NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `finance_categories`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `finance_category_mappings_payee_idx` ON `finance_category_mappings` (`normalized_payee`);--> statement-breakpoint
CREATE TABLE `finance_column_mappings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`header_signature` text NOT NULL,
	`institution_id` integer,
	`mapping` text NOT NULL,
	`date_format` text,
	`label` text,
	`created_at` text DEFAULT (current_timestamp) NOT NULL,
	FOREIGN KEY (`institution_id`) REFERENCES `finance_institutions`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `finance_column_mappings_sig_idx` ON `finance_column_mappings` (`header_signature`);
