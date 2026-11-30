ALTER TABLE `finance_insights_settings` ADD COLUMN `goal_drift_percent` REAL NOT NULL DEFAULT 20;--> statement-breakpoint
ALTER TABLE `finance_insights_settings` ADD COLUMN `concentration_percent` REAL NOT NULL DEFAULT 50;--> statement-breakpoint
ALTER TABLE `finance_insights_settings` ADD COLUMN `stale_fx_rate_days` INTEGER NOT NULL DEFAULT 30;
