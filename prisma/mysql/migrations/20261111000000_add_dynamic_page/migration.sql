-- CreateTable
CREATE TABLE `DynamicPage` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(255) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `template` VARCHAR(50) NOT NULL DEFAULT 'GENERAL',
    `category` VARCHAR(100) NULL,
    `excerpt` TEXT NULL,
    `content` MEDIUMTEXT NOT NULL,
    `customData` MEDIUMTEXT NULL,
    `coverImagePath` VARCHAR(500) NULL,
    `coverImageAlt` VARCHAR(255) NULL,
    `metaTitle` VARCHAR(255) NULL,
    `metaDescription` TEXT NULL,
    `isPublished` BOOLEAN NOT NULL DEFAULT false,
    `publishedAt` DATETIME(3) NULL,
    `views` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `DynamicPage_slug_key`(`slug`),
    INDEX `DynamicPage_isPublished_publishedAt_idx`(`isPublished`, `publishedAt`),
    INDEX `DynamicPage_template_isPublished_idx`(`template`, `isPublished`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
