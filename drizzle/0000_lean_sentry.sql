CREATE TABLE `connectors` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`desk` text NOT NULL,
	`label` text NOT NULL,
	`digest` text,
	`created` integer NOT NULL,
	`checked` integer,
	`revoked` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `connectors_digest_unique` ON `connectors` (`digest`);--> statement-breakpoint
CREATE INDEX `owner_links` ON `connectors` (`owner`,`created`);--> statement-breakpoint
CREATE TABLE `runs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`connector` text NOT NULL,
	`external` text NOT NULL,
	`task` text NOT NULL,
	`state` text NOT NULL,
	`message` text NOT NULL,
	`url` text NOT NULL,
	`exa` integer NOT NULL,
	`started` integer NOT NULL,
	`updated` integer NOT NULL,
	`seq` integer NOT NULL,
	FOREIGN KEY (`connector`) REFERENCES `connectors`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `run_identity` ON `runs` (`connector`,`external`);--> statement-breakpoint
CREATE INDEX `recent_updates` ON `runs` (`connector`,`updated`);--> statement-breakpoint
CREATE INDEX `live_runs` ON `runs` (`connector`,`state`,`updated`);