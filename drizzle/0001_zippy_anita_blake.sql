CREATE TABLE `ai_signals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`applicationId` int NOT NULL,
	`questionId` int NOT NULL,
	`signals` json NOT NULL,
	`model` varchar(120),
	`generatedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `ai_signals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `application_questions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`cycleId` int NOT NULL,
	`sectionId` int NOT NULL,
	`text` text NOT NULL,
	`type` enum('short_answer','long_answer','paragraph','multiple_choice','multiple_select','yes_no','rating','numeric','date','dropdown') NOT NULL,
	`options` json,
	`marks` int NOT NULL DEFAULT 0,
	`weightage` int NOT NULL DEFAULT 0,
	`isRequired` boolean NOT NULL DEFAULT false,
	`evaluatorVisibility` json,
	`aiEligible` boolean NOT NULL DEFAULT false,
	`rubric` text,
	`correctAnswer` text,
	`status` enum('DRAFT','PUBLISHED','UNPUBLISHED') NOT NULL DEFAULT 'DRAFT',
	`displayOrder` int NOT NULL DEFAULT 0,
	`createdBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `application_questions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `application_sections` (
	`id` int AUTO_INCREMENT NOT NULL,
	`cycleId` int NOT NULL,
	`name` varchar(120) NOT NULL,
	`description` text,
	`displayOrder` int NOT NULL DEFAULT 0,
	`isEnabled` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `application_sections_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `applications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`applicationId` varchar(32) NOT NULL,
	`cycleId` int NOT NULL,
	`candidateId` int NOT NULL,
	`status` enum('Draft','Submitted','Under Review','Shortlisted','Interview Scheduled','Interview Completed','Project Required','Project Completed','Selected','Not Selected','Hold','Withdrawn','Archived') NOT NULL DEFAULT 'Draft',
	`answers` json,
	`isSubmitted` boolean NOT NULL DEFAULT false,
	`submittedAt` timestamp,
	`submittedVersion` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `applications_id` PRIMARY KEY(`id`),
	CONSTRAINT `applications_applicationId_unique` UNIQUE(`applicationId`)
);
--> statement-breakpoint
CREATE TABLE `audit_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`actorId` int NOT NULL,
	`action` varchar(120) NOT NULL,
	`entityType` varchar(80) NOT NULL,
	`entityId` varchar(80),
	`metadata` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `audit_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `candidates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(180) NOT NULL,
	`email` varchar(320) NOT NULL,
	`phone` varchar(40),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `candidates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `evaluations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`applicationId` int NOT NULL,
	`evaluatorId` int NOT NULL,
	`evaluatorRole` enum('Super Admin','Founder','FPTM-RamyaSree','FPTM-Akash') NOT NULL,
	`scores` json,
	`totalScore` int NOT NULL DEFAULT 0,
	`remarks` text,
	`isSubmitted` boolean NOT NULL DEFAULT false,
	`submittedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `evaluations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `recruitment_cycles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(160) NOT NULL,
	`year` int NOT NULL,
	`state` enum('CLOSED','PREVIEW','OPEN','PAUSED','ARCHIVED') NOT NULL DEFAULT 'CLOSED',
	`publicMessage` text,
	`isPublished` boolean NOT NULL DEFAULT false,
	`createdBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `recruitment_cycles_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `workflow_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`applicationId` int,
	`actorId` int NOT NULL,
	`type` varchar(80) NOT NULL,
	`fromStatus` varchar(80),
	`toStatus` varchar(80),
	`metadata` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `workflow_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` enum('user','Super Admin','Founder','FPTM-RamyaSree','FPTM-Akash') NOT NULL DEFAULT 'user';