# API

Publik
- `GET /api/options`: kelas dan paket (`soldOut` saja, tanpa jumlah sisa)
- `POST /api/claim` `{name,email,grade,packageSlug,consent:true}` → 200 `{code,packageLabel}` | 400 `VALIDATION`/`INVALID_PACKAGE` | 409 `ALREADY_CLAIMED`/`OUT_OF_STOCK` | 429

Admin (cookie sesi)
- `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/me`
- `GET /api/admin/stats`
- `POST /api/admin/codes` `{packageSlug, codes}` (maks 5000 per kirim)
- `GET /api/admin/claims?page&pageSize&package&q`
- `GET /api/admin/claims.csv?package&q`
