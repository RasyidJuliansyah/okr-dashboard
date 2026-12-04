#!/usr/bin/env bash
# Menjalankan migrasi. Kode aktivasi dimasukkan lewat halaman admin, bukan script ini.
set -euo pipefail
: "${MYSQL_URL:?Isi MYSQL_URL, contoh: mysql -h localhost -u root -p nama_db}"
mysql ${MYSQL_URL} < db/migrations/001_init.sql
