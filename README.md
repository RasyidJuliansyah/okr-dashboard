# klaim-reward-tryout

Webapp klaim kode aktivasi Skolla Apps (Tryout Premium) untuk tim PR Skolla. Lihat `CLAUDE.md` untuk aturan bisnis dan `docs/PLAN.md` untuk status.

## Mulai cepat (tanpa database, mode demo)
```bash
npm install
cp .env.example .env      # isi SESSION_SECRET (>=32 karakter), ADMIN_USERNAME, ADMIN_PASSWORD (>=10 karakter)
USE_MEMORY_STORE=1 npm run dev
```
Buka http://localhost:5173 (siswa) dan http://localhost:5173/admin (admin). Data demo hilang saat server berhenti.

## Dengan MySQL
1. Buat database, lalu jalankan `db/migrations/001_init.sql`.
2. Isi `DATABASE_URL` di `.env`, hapus `USE_MEMORY_STORE`.
3. `npm run dev`. Masukkan kode lewat tab Input Kode di halaman admin.
4. Produksi: `npm run build && npm start`. Set `TRUST_PROXY=1` bila di belakang reverse proxy, dan pakai HTTPS.

## Tes
`npm test` (tanpa database). Untuk tes konkurensi MySQL: `TEST_DATABASE_URL=mysql://user:pass@localhost:3306/klaim_reward_test npm test`. Tabel `activation_codes` di database itu dikosongkan, jadi pakai database khusus tes.
