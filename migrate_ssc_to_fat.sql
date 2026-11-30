-- ====================================================================
-- SKOLLA BSC & OKR SUITE - MIGRATION DELTA
-- Perihal     : Rename SSC -> FAT (Finance Accounting Tax) di kolom string
-- Database    : MySQL 8.0+ (`skolla_okr`)
-- Sifat Script: Idempotent (aman dijalankan berulang kali)
-- Catatan     : kpi.department sengaja tidak diubah (menunggu keputusan pemetaan)
-- ====================================================================

START TRANSACTION;

-- 1. KR yang masih ditandai SSC -> FAT (hindari duplikat unique key_result+department)
UPDATE kr_department kd
SET kd.department = 'FAT'
WHERE kd.department = 'SSC'
  AND NOT EXISTS (
    SELECT 1 FROM (SELECT key_result_id FROM kr_department WHERE department = 'FAT') x
    WHERE x.key_result_id = kd.key_result_id
  );
DELETE FROM kr_department WHERE department = 'SSC';

-- 2. Kolom string team.department mengikuti department_id
UPDATE team t
JOIN department d ON d.id = t.department_id
SET t.department = d.value
WHERE d.value = 'FAT' AND (t.department IS NULL OR t.department <> 'FAT');

COMMIT;

-- Verifikasi (harus kosong):
-- SELECT * FROM kr_department WHERE department = 'SSC';
-- SELECT * FROM team WHERE department = 'SSC';
