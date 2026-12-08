CREATE TABLE `customer_auth_challenges` (
	`state_hash` text PRIMARY KEY NOT NULL,
	`browser_hash` text NOT NULL,
	`origin` text NOT NULL,
	`encrypted_payload` text NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`consumed_at` integer
);
--> statement-breakpoint
CREATE INDEX `customer_auth_browser_time_idx` ON `customer_auth_challenges` (`browser_hash`,`created_at`);--> statement-breakpoint
CREATE INDEX `customer_auth_time_idx` ON `customer_auth_challenges` (`created_at`);--> statement-breakpoint
CREATE TABLE `customer_auth_identities` (
	`issuer` text NOT NULL,
	`subject` text NOT NULL,
	`email` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`email`) REFERENCES `accounts`(`email`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `customer_auth_subject_idx` ON `customer_auth_identities` (`issuer`,`subject`);--> statement-breakpoint
CREATE UNIQUE INDEX `customer_auth_email_idx` ON `customer_auth_identities` (`issuer`,`email`);--> statement-breakpoint
CREATE TABLE `customer_auth_sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`issuer` text NOT NULL,
	`subject` text NOT NULL,
	`origin` text NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`revoked_at` integer,
	FOREIGN KEY (`email`) REFERENCES `accounts`(`email`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `customer_auth_session_expiry_idx` ON `customer_auth_sessions` (`expires_at`);