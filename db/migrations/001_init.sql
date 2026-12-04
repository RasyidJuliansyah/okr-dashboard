-- 001_init: tabel kode aktivasi dan klaim.
-- Jalankan sekali di database MySQL 8+ (atau MariaDB 10.6+). Butuh dukungan InnoDB row lock.
-- Satu baris = satu kode. Kolom claim_* terisi saat kode dipasang ke satu email.
CREATE TABLE IF NOT EXISTS activation_codes (
  id            INT          NOT NULL AUTO_INCREMENT,
  code          VARCHAR(64)  CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  package_slug  VARCHAR(32)  NOT NULL,
  claimed_at    DATETIME(3)  NULL,
  claim_name    VARCHAR(120) NULL,
  claim_email   VARCHAR(254) NULL,
  claim_grade   TINYINT      NULL,
  created_at    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_code (code),
  UNIQUE KEY uq_claim_email (claim_email),
  KEY idx_package_claim (package_slug, claimed_at, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
