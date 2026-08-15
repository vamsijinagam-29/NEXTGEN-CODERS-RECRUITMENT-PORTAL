CREATE TABLE `generated_reports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`applicationId` int NOT NULL,
	`reportType` enum('application_summary','evaluation_report') NOT NULL,
	`fileName` varchar(200) NOT NULL,
	`fileKey` varchar(300),
	`generatedBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `generated_reports_id` PRIMARY KEY(`id`)
);
