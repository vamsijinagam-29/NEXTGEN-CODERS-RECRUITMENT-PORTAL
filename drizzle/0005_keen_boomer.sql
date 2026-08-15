ALTER TABLE `applications` ADD `referralCode` varchar(80);--> statement-breakpoint
ALTER TABLE `applications` ADD `referralPerson` varchar(80);--> statement-breakpoint
ALTER TABLE `applications` ADD `resultsApproved` boolean DEFAULT false NOT NULL;