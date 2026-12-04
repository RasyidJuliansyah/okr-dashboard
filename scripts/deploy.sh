#!/usr/bin/env bash
set -euo pipefail
npm ci
npm run typecheck
npm test
npm run build
echo "Build selesai. Jalankan dengan: npm start (NODE_ENV=production, butuh .env lengkap)."
