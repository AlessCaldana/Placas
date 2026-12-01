-- AlterTable: material translated per language (NULL = use the product's own material).
ALTER TABLE `product_translations` ADD COLUMN `material` VARCHAR(120) NULL;
