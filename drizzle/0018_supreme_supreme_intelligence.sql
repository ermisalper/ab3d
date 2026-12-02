CREATE TABLE `customer_email_codes` (
	`id` text PRIMARY KEY NOT NULL,
	`email_hash` text NOT NULL,
	`browser_hash` text NOT NULL,
	`origin` text NOT NULL,
	`brand` text NOT NULL,
	`code_hash` text NOT NULL,
	`encrypted_payload` text NOT NULL,
	`delivery_state` text DEFAULT 'sending' NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`used_at` integer,
	`superseded_at` integer
);
--> statement-breakpoint
CREATE INDEX `customer_email_code_admission_idx` ON `customer_email_codes` (`email_hash`,`created_at`);--> statement-breakpoint
CREATE INDEX `customer_email_code_browser_idx` ON `customer_email_codes` (`browser_hash`,`created_at`);--> statement-breakpoint
CREATE INDEX `customer_email_code_time_idx` ON `customer_email_codes` (`created_at`);