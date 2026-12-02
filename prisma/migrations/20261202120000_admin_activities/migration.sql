-- CreateTable: activity log of the panel accounts (read by SUPERADMIN only).
CREATE TABLE `admin_activities` (
    `id` CHAR(36) NOT NULL,
    `actorId` CHAR(36) NULL,
    `actorName` VARCHAR(120) NOT NULL,
    `actorEmail` VARCHAR(254) NULL,
    `action` VARCHAR(40) NOT NULL,
    `targetType` VARCHAR(40) NULL,
    `targetId` VARCHAR(64) NULL,
    `targetLabel` VARCHAR(200) NULL,
    `details` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `admin_activities_createdAt_idx`(`createdAt`),
    INDEX `admin_activities_actorId_createdAt_idx`(`actorId`, `createdAt`),
    INDEX `admin_activities_action_createdAt_idx`(`action`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `admin_activities` ADD CONSTRAINT `admin_activities_actorId_fkey` FOREIGN KEY (`actorId`) REFERENCES `admin_users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
