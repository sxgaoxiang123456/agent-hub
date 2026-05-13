CREATE TABLE `runs` (
	`id` text PRIMARY KEY NOT NULL,
	`status` text NOT NULL,
	`prompt_summary` text NOT NULL,
	`model_id` text NOT NULL,
	`total_duration_ms` integer NOT NULL,
	`total_tokens` integer,
	`input_tokens` integer,
	`output_tokens` integer,
	`created_at` integer NOT NULL,
	`error_message` text
);
--> statement-breakpoint
CREATE INDEX `runs_createdAt_idx` ON `runs` (`created_at`);--> statement-breakpoint
CREATE INDEX `runs_status_idx` ON `runs` (`status`);--> statement-breakpoint
CREATE INDEX `runs_modelId_idx` ON `runs` (`model_id`);--> statement-breakpoint
CREATE TABLE `spans` (
	`id` text PRIMARY KEY NOT NULL,
	`run_id` text NOT NULL,
	`parent_id` text,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`start_time` integer NOT NULL,
	`end_time` integer NOT NULL,
	`duration_ms` integer NOT NULL,
	`input` text,
	`output` text,
	`error` text,
	`metadata` text,
	`depth` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`run_id`) REFERENCES `runs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `spans_runId_startTime_idx` ON `spans` (`run_id`,`start_time`);--> statement-breakpoint
CREATE INDEX `spans_parentId_idx` ON `spans` (`parent_id`);