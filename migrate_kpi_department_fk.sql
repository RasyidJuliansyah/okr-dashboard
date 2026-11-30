-- ====================================================================
-- SKOLLA BSC & OKR SUITE - MIGRATION DELTA
-- Perihal     : kpi.department (string bebas) -> kpi.department_id (FK ke department.id)
-- Database    : MySQL 8.0+ (`skolla_okr`)
-- Sifat Script: Idempotent (aman dijalankan berulang kali)
-- Aturan      : 'ALL' / NULL / '' => department_id NULL (KPI berlaku semua dept)
-- Prasyarat   : department 'FAT' dan 'HR_LEGAL' sudah ada (cek di bawah)
-- ====================================================================

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 1. Tambah kolom department_id jika belum ada
SET @exist := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'kpi' AND COLUMN_NAME = 'department_id');
-- collation kolom FK harus sama dengan department.id (beda antar environment)
SET @coll := (SELECT COLLATION_NAME FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'department' AND COLUMN_NAME = 'id');
SET @sql := IF(@exist = 0, CONCAT('ALTER TABLE `kpi` ADD COLUMN `department_id` VARCHAR(191) CHARACTER SET utf8mb4 COLLATE ', @coll, ' NULL AFTER `description`'), 'SELECT 1');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

-- 1b. Koreksi collation kolom jika berbeda dari department.id
SET @cur := (SELECT COLLATION_NAME FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'kpi' AND COLUMN_NAME = 'department_id');
SET @sql := IF(@cur <> @coll, CONCAT('ALTER TABLE `kpi` MODIFY COLUMN `department_id` VARCHAR(191) CHARACTER SET utf8mb4 COLLATE ', @coll, ' NULL'), 'SELECT 1');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

-- 2. Backfill dari string lama (hanya jika kolom lama masih ada)
SET @old := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'kpi' AND COLUMN_NAME = 'department');
SET @sql := IF(@old = 1, 'UPDATE `kpi` k JOIN `department` d ON d.`value` COLLATE utf8mb4_unicode_ci = CASE UPPER(TRIM(k.`department`))
    WHEN ''B2B EXPANSION''        THEN ''B2B_CORPORATE''
    WHEN ''B2B_CORPORATION''      THEN ''B2B_CORPORATE''
    WHEN ''SERVICE ACCOUNT''      THEN ''SERVICE_ACCOUNT''
    WHEN ''SHARED SERVICE CENTER'' THEN ''FAT''
    WHEN ''SSC''                  THEN ''FAT''
    WHEN ''FINANCE''              THEN ''FAT''
    WHEN ''HR''                   THEN ''HR_LEGAL''
    ELSE UPPER(TRIM(k.`department`)) END
  SET k.`department_id` = d.`id`
  WHERE k.`department_id` IS NULL', 'SELECT 1');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

-- 3. Cek baris yang belum terpetakan (selain ALL/NULL/kosong). HARUS 0 sebelum kolom lama di-drop.
SET @unmapped := 0;
SET @sql := IF(@old = 1, 'SELECT COUNT(*) INTO @unmapped FROM `kpi` WHERE `department_id` IS NULL
     AND `department` IS NOT NULL AND TRIM(`department`) <> '''' AND UPPER(TRIM(`department`)) <> ''ALL''', 'SELECT 1');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;
SELECT @unmapped AS unmapped_kpi_rows;

-- 4. FK + index department_id
SET @exist := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'kpi' AND CONSTRAINT_NAME = 'Kpi_departmentId_fkey');
SET @sql := IF(@exist = 0, 'ALTER TABLE `kpi` ADD INDEX `Kpi_departmentId_idx` (`department_id`), ADD CONSTRAINT `Kpi_departmentId_fkey` FOREIGN KEY (`department_id`) REFERENCES `department`(`id`) ON DELETE SET NULL ON UPDATE CASCADE', 'SELECT 1');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

-- 5. Drop kolom string lama (hanya jika semua terpetakan)
SET @sql := IF(@old = 1 AND @unmapped = 0, 'ALTER TABLE `kpi` DROP INDEX `Kpi_department_idx`, DROP COLUMN `department`', 'SELECT ''SKIP drop kolom department (masih ada baris unmapped atau sudah di-drop)'' AS info');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

-- Verifikasi:
-- SELECT d.value, COUNT(*) FROM kpi k LEFT JOIN department d ON d.id = k.department_id GROUP BY 1;
