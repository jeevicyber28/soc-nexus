CREATE TABLE `alerts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`externalId` int NOT NULL,
	`occurredAt` timestamp NOT NULL,
	`severity` enum('Critical','High','Medium','Low') NOT NULL,
	`source` varchar(64) NOT NULL,
	`host` varchar(128) NOT NULL,
	`sourceIp` varchar(64) NOT NULL,
	`destinationIp` varchar(64) NOT NULL,
	`description` text NOT NULL,
	`status` enum('Open','Investigating','Closed') NOT NULL DEFAULT 'Open',
	`techniqueId` varchar(32) NOT NULL,
	`domain` varchar(255),
	`hash` varchar(128),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `alerts_id` PRIMARY KEY(`id`),
	CONSTRAINT `alerts_externalId_unique` UNIQUE(`externalId`)
);
--> statement-breakpoint
CREATE TABLE `endpoints` (
	`id` int AUTO_INCREMENT NOT NULL,
	`hostname` varchar(128) NOT NULL,
	`ip` varchar(64) NOT NULL,
	`operatingSystem` varchar(128) NOT NULL,
	`endpointStatus` enum('Online','Isolated','Offline') NOT NULL DEFAULT 'Online',
	`endpointRisk` enum('Critical','High','Medium','Low') NOT NULL DEFAULT 'Low',
	`lastSeen` timestamp NOT NULL,
	CONSTRAINT `endpoints_id` PRIMARY KEY(`id`),
	CONSTRAINT `endpoints_hostname_unique` UNIQUE(`hostname`)
);
--> statement-breakpoint
CREATE TABLE `incidents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`externalId` varchar(32) NOT NULL,
	`title` varchar(255) NOT NULL,
	`incidentSeverity` enum('Critical','High','Medium','Low') NOT NULL,
	`incidentStatus` enum('New','Investigating','Contained','Resolved') NOT NULL DEFAULT 'New',
	`affectedHosts` text NOT NULL,
	`relatedAlertIds` text NOT NULL,
	`assignedAnalyst` varchar(128) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `incidents_id` PRIMARY KEY(`id`),
	CONSTRAINT `incidents_externalId_unique` UNIQUE(`externalId`)
);
--> statement-breakpoint
CREATE TABLE `integration_settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`mode` enum('mock','real') NOT NULL DEFAULT 'mock',
	`connector` varchar(64) NOT NULL,
	`enabled` boolean NOT NULL DEFAULT true,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `integration_settings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `investigations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`alertExternalId` int NOT NULL,
	`summary` text NOT NULL,
	`recommendation` text NOT NULL,
	`evidence` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `investigations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `reports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`externalId` varchar(48) NOT NULL,
	`incidentExternalId` varchar(32) NOT NULL,
	`content` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `reports_id` PRIMARY KEY(`id`),
	CONSTRAINT `reports_externalId_unique` UNIQUE(`externalId`)
);
--> statement-breakpoint
CREATE TABLE `response_actions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`incidentExternalId` varchar(32) NOT NULL,
	`action` varchar(128) NOT NULL,
	`approved` boolean NOT NULL DEFAULT false,
	`simulatedResult` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `response_actions_id` PRIMARY KEY(`id`)
);
