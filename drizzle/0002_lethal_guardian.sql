CREATE TABLE `ai_diagrams` (
	`id` text PRIMARY KEY NOT NULL,
	`notebook_id` text NOT NULL,
	`user_id` text NOT NULL,
	`original_prompt` text NOT NULL,
	`diagram_type` text NOT NULL,
	`mermaid_code` text NOT NULL,
	`tldraw_shape_ids` text,
	`is_active` integer DEFAULT true NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`created_at` integer,
	`updated_at` integer,
	FOREIGN KEY (`notebook_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `ai_rate_limit` (
	`user_id` text PRIMARY KEY NOT NULL,
	`request_count` integer DEFAULT 0 NOT NULL,
	`window_start` integer NOT NULL,
	`last_request` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `ai_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`notebook_id` text NOT NULL,
	`user_id` text NOT NULL,
	`prompt_hash` text NOT NULL,
	`request_type` text NOT NULL,
	`response_time_ms` integer,
	`success` integer NOT NULL,
	`error_type` text,
	`diagram_type` text,
	`input_tokens` integer,
	`output_tokens` integer,
	`cost` real,
	`created_at` integer,
	FOREIGN KEY (`notebook_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
