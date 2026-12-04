# Arsitektur

Vue SPA (`src/`) memanggil Express (`server/app.ts`) lewat `/api`. Express menyajikan `dist/` di produksi.

Satu tabel `activation_codes`: satu baris per kode, kolom `claim_*` terisi saat kode dipasang ke email. `CodeStore` adalah antarmuka penyimpanan dengan dua implementasi: `MysqlStore` dan `MemoryStore` (tes dan demo).

Klaim (`MysqlStore.claim`): transaksi READ COMMITTED, cek email, lalu satu `UPDATE ... WHERE package_slug=? AND claimed_at IS NULL ORDER BY id LIMIT 1`. Bila 0 baris berubah, stok habis. UNIQUE KEY pada `claim_email` menangkap balapan email yang sama (ER_DUP_ENTRY). Deadlock (1213) diulang maksimal 3 kali.

Admin: satu akun dari `.env`, JWT 12 jam di cookie httpOnly SameSite=strict.
