PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_projects` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`user_id` text NOT NULL,
	`parent_id` text,
	`type` text DEFAULT 'folder' NOT NULL,
	`thumbnail_url` text,
	`data` text,
	`created_at` integer,
	`updated_at` integer,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_projects`("id", "name", "description", "user_id", "parent_id", "type", "thumbnail_url", "data", "created_at", "updated_at") SELECT "id", "name", "description", "user_id", "parent_id", "type", "thumbnail_url", "data", "created_at", "updated_at" FROM `projects`;--> statement-breakpoint
DROP TABLE `projects`;--> statement-breakpoint
ALTER TABLE `__new_projects` RENAME TO `projects`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
ALTER TABLE `accounts` ADD `text_type` text;--> statement-breakpoint
ALTER TABLE `accounts` DROP COLUMN `token_type`;