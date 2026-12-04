# klaim-reward-tryout

Mini webapp untuk tim PR Skolla. Siswa mengisi nama, email, kelas, dan memilih paket reward. Sistem menampilkan satu kode aktivasi Skolla Apps (Tryout Premium TKA/SNBT/SNBP) di layar, sekali saja. Admin memasukkan stok kode dan memantau kode yang sudah dipakai.

PRD: https://claude.ai/artifact/PCnYrjh2BQkCpuotSaykbH

## Aturan bisnis (jangan diubah tanpa persetujuan PM)
1. Kode tampil di layar tepat sekali. Tidak ada endpoint yang bisa menampilkan ulang kode ke siswa.
2. Satu email, satu kode, apa pun paketnya. Email dinormalkan (trim, huruf kecil). Dijaga oleh pre-check dan UNIQUE KEY `claim_email`.
3. Kode yang sudah berpasangan dengan email tidak pernah diberikan lagi.
4. Tujuh paket, slug di `server/packages.ts`. Paket yang tampil mengikuti kelas.

## Tech stack
- Frontend: Vue 3 + Vite + Vuetify 4 (TypeScript), font Rubik
- Backend: Node + Express 5 + TypeScript (dijalankan dengan tsx), zod 4
- Database: MySQL 8 lewat `mysql2` dan SQL manual (bukan Prisma)
- Test: Vitest + supertest

## Perintah
- `npm run dev`: server (port 3000) dan Vite (port 5173, proxy /api)
- `npm run typecheck`, `npm test`, `npm run build`
- `npm start`: produksi, menyajikan `dist/` dari Express
- Demo tanpa database: `USE_MEMORY_STORE=1 npm run dev:server` (ditolak saat NODE_ENV=production)
- Tes MySQL nyata: `TEST_DATABASE_URL=mysql://... npm test` (mengosongkan tabel `activation_codes`)

## Struktur
- `server/`: app.ts (route), store.ts (interface CodeStore), mysqlStore.ts, memoryStore.ts, validation.ts, packages.ts, config.ts
- `db/migrations/`: SQL, jalankan manual berurutan
- `src/`: views, components, services/api.ts, plugins/vuetify.ts
- `tests/unit`, `tests/integration`

## Konvensi
- Klaim harus atomik: satu transaksi, `UPDATE ... WHERE claimed_at IS NULL ... LIMIT 1`. Jangan diganti SELECT lalu UPDATE.
- Jangan pernah mencatat (log) kode aktivasi, email, atau nama siswa.
- Semua respons `/api` memakai `Cache-Control: no-store`.
- Secret hanya lewat `.env`. `.env.example` berisi nama variabel saja.
- Waktu disimpan UTC, ditampilkan WIB.

## Jangan lakukan
- Jangan menambah endpoint yang mengembalikan kode ke siswa selain respons `POST /api/claim`.
- Jangan menaruh sisa stok di respons publik (hanya `soldOut`).
- Warna tema di `src/plugins/vuetify.ts` masih sementara, ganti dengan token resmi dari `skolla-design-tokens`.
