-- CreateTable
CREATE TABLE `relationship_activities` (
    `id` VARCHAR(191) NOT NULL,
    `relationshipId` VARCHAR(191) NOT NULL,
    `action` ENUM('REQUEST_SENT', 'REQUEST_ACCEPTED', 'REQUEST_REJECTED', 'REQUEST_CANCELLED', 'RELATIONSHIP_REMOVED', 'RELATIONSHIP_BLOCKED', 'RELATIONSHIP_UNBLOCKED') NOT NULL,
    `performedById` VARCHAR(191) NOT NULL,
    `previousStatus` ENUM('PENDING', 'ACCEPTED', 'BLOCKED') NULL,
    `newStatus` ENUM('PENDING', 'ACCEPTED', 'BLOCKED') NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `relationship_activities` ADD CONSTRAINT `relationship_activities_relationshipId_fkey` FOREIGN KEY (`relationshipId`) REFERENCES `relationships`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `relationship_activities` ADD CONSTRAINT `relationship_activities_performedById_fkey` FOREIGN KEY (`performedById`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
