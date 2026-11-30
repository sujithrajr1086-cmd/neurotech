CREATE TABLE `enquiries` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`phone` text NOT NULL,
	`email` text NOT NULL,
	`program` text NOT NULL,
	`payload` text NOT NULL,
	`fingerprint` text NOT NULL,
	`created_at` integer NOT NULL,
	`notification_status` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `enquiries_fingerprint_unique` ON `enquiries` (`fingerprint`);--> statement-breakpoint
CREATE TABLE `enquiry_rate_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`count` integer NOT NULL,
	`expires_at` integer NOT NULL
);
