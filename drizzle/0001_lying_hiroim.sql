CREATE TABLE `checkHistory` (
	`id` int AUTO_INCREMENT NOT NULL,
	`urlMonitorId` int NOT NULL,
	`status` enum('online','offline','error') NOT NULL,
	`statusCode` int,
	`responseTime` int,
	`errorMessage` text,
	`checkedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `checkHistory_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `urlMonitors` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`url` varchar(2048) NOT NULL,
	`status` enum('online','offline','pending') NOT NULL DEFAULT 'pending',
	`statusCode` int,
	`lastCheckedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `urlMonitors_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `checkHistory` ADD CONSTRAINT `checkHistory_urlMonitorId_urlMonitors_id_fk` FOREIGN KEY (`urlMonitorId`) REFERENCES `urlMonitors`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `urlMonitors` ADD CONSTRAINT `urlMonitors_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;