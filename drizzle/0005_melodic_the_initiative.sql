CREATE TABLE `forge_rooms` (
	`code` text PRIMARY KEY NOT NULL,
	`version` integer NOT NULL,
	`data_json` text NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `forge_expiry_idx` ON `forge_rooms` (`expires_at`);