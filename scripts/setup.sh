#!/usr/bin/env bash
set -euo pipefail
npm install
[ -f .env ] || cp .env.example .env
echo "Isi .env (SESSION_SECRET, ADMIN_USERNAME, ADMIN_PASSWORD, DATABASE_URL), lalu jalankan db/migrations/001_init.sql."
