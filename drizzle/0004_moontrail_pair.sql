CREATE TABLE `moontrail_rooms` (
	`code` text PRIMARY KEY NOT NULL,
	`version` integer NOT NULL,
	`data_json` text NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `moontrail_expiry_idx` ON `moontrail_rooms` (`expires_at`);