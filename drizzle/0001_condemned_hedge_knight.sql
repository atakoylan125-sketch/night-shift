CREATE TABLE `short_lived` (
	`id` text PRIMARY KEY NOT NULL,
	`payload` text NOT NULL,
	`etag` text NOT NULL,
	`channel` text,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `expire_short` ON `short_lived` (`expires`);--> statement-breakpoint
CREATE INDEX `inactive_links` ON `connectors` (`checked`,`created`);--> statement-breakpoint
CREATE INDEX `expire_runs` ON `runs` (`updated`);