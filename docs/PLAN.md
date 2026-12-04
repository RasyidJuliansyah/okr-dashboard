# Rencana pengembangan: klaim-reward-tryout

Diperbarui 4 Desember 2026. Disusun dari tiga sumber:

- PRD: `docs/PRD Mini Webapp Klaim Kode Aktivasi Tryout Premium.md`
- Figma: https://www.figma.com/design/HfVgNYrD4Uzem3wYBCquqZ/Untitled (8 layar; "Frame 1" kosong)
- Hasil membaca kode di repo pada tanggal yang sama

## Tujuan

Siswa kelas 6 SD, 9 SMP, dan 10 sampai 12 SMA mendapat satu kode aktivasi Tryout Premium sesuai kelas dan paketnya tanpa dibagikan manual oleh tim PR. Tim PR bisa memasukkan stok kode dan memantau pemakaiannya sendiri.

## Kondisi sekarang

### Sudah ada di kode

Status ini hasil membaca kode, belum diverifikasi dengan tes. `node_modules` belum terpasang, jadi `npm test` dan `npm run typecheck` belum bisa jalan di mesin ini. Tes MySQL nyata juga belum pernah dijalankan.

- [x] Form siswa (nama, email, kelas, paket mengikuti kelas, persetujuan data)
- [x] Klaim atomik di `MysqlStore.claim`, satu email satu kode, kode tampil sekali
- [x] Login admin satu akun dari `.env`, JWT 12 jam di cookie httpOnly
- [x] Admin: ringkasan stok, tempel kode untuk satu paket, daftar klaim dengan cari, filter, dan unduh CSV
- [x] Rate limit klaim (100 per 15 menit per IP). Batas login dihapus atas keputusan PM (lihat Keputusan)
- [x] Tes unit dan integrasi untuk `MemoryStore` dan API

### Celah terhadap PRD dan Figma

| Area | PRD atau Figma | Kode sekarang |
| --- | --- | --- |
| Input kode lewat CSV (PRD: Must) | Unggah `.csv` atau tempel isinya, satu kolom atau dua kolom `paket,kode`, pratinjau sebelum simpan, nomor baris untuk baris bermasalah | Belum ada. Hanya tempel kode untuk satu paket. Pemisahnya spasi, koma, dan titik koma, sehingga baris `snbt-12,KODE` akan terbaca sebagai dua kode |
| Captcha (PRD: Must) | Captcha di form siswa | Belum ada, baru rate limit |
| Tata letak admin | Sidebar (Ringkasan, Input Kode, Daftar Klaim, Keluar), top bar "Tim PR Skolla", tiap menu jadi halaman sendiri | Satu halaman dengan tab |
| Ringkasan admin | 4 kartu (Total, Terpakai, Tersisa, Paket Perlu Perhatian), banner paket habis dengan tautan "Input kode", chip Tersedia/Hampir habis/Habis, donut Terpakai vs Sisa | 3 kartu, chip hanya untuk Habis dan Hampir habis, tanpa banner dan donut |
| Input Kode (tempel) | Panel "Aturan input" di kanan, tombol Batal | Form saja |
| Daftar Klaim | Jumlah klaim di judul, tombol "Unduh CSV", paket tampil sebagai chip | Fungsinya sama, tampilannya belum |
| Login admin | Kartu di tengah dengan wordmark, label di atas field, catatan sesi 12 jam | Pakai `PageShell`, label melayang |
| Form siswa | Header wordmark, label di atas field dengan tanda wajib merah, catatan kaki "Satu email hanya bisa mengambil satu kode, apa pun paketnya." | Label melayang, tanpa header dan catatan kaki |
| Email sudah klaim | Pesan merah di bawah field email | Alert umum di atas tombol |
| Kode tampil | Ikon sukses, "Klaim berhasil", chip paket, kotak kode, tombol Salin bergaris tepi, peringatan kuning berikon | Mirip, gaya berbeda (kotak bergaris putus, tombol penuh) |
| Warna dan tipografi | Biru tua sebagai warna utama, latar abu kebiruan, font Rubik | Warna sementara di `src/plugins/vuetify.ts` |

### Sisa scaffold yang perlu dirapikan

- `_to_delete/database.ts` (satu baris komentar, sudah di-ignore)
- `src/components/auth/` (folder kosong)
- `agent/` dan `.DS_Store` yang tidak dipakai
- Belum ada commit sama sekali. Branch aktif `master`, sedangkan branch utama tercatat `main`.

## Rencana per fase

Satu tugas per sesi atau per giliran. Tugas dicentang setelah tes lolos dan sudah di-commit. Ukuran S, M, dan L hanya perkiraan kasar untuk urutan kerja, bukan estimasi waktu.

### Fase 0. Fondasi (kerjakan lebih dulu)

- [x] **0.1** Pasang dependency dan ukur kondisi awal (S). Hasil 4 Des 2026: `npm install` OK (0 vulnerability), `npm run typecheck` OK, `npm run build` OK, `npm test` 28 lolos, 3 dilewati (tes MySQL, butuh `TEST_DATABASE_URL`).
- [ ] **0.2** Rapikan repo dan commit pertama (S). Sudah: `_to_delete/` dan folder `src/components/auth` kosong dihapus; file aplikasi sudah di-stage (56 file). Tertahan: hook `secret-scan.sh` memblokir commit karena nama variabel `ADMIN_PASSWORD` di `tests/integration/api.test.ts` dianggap secret (positif palsu). Belum diputuskan: branch `master` atau `main`. `agent/`, `.agents/`, dan `.claude/` sengaja tidak di-commit.
- [x] **0.3** Tes dengan MySQL nyata (M). Selesai 4 Des 2026: database `klaim_reward_test`, 32 tes lolos termasuk tes konkurensi (150 klaim bersamaan pada 100 kode, 10 email sama bersamaan). Jalankan `db/migrations/001_init.sql` di MySQL lokal, lalu `TEST_DATABASE_URL=... npm test`. Tambahkan tes klaim bersamaan: misalnya 50 klaim paralel ke paket berstok 10 harus menghasilkan tepat 10 sukses, tanpa kode ganda. PRD menjadikan uji ini syarat lolos fase internal testing.

### Fase 1. Input kode lewat CSV (PRD: Must). Selesai 4 Des 2026.

Perubahan backend terbesar, jadi dikerjakan sebelum perombakan tampilan.

- [x] **1.1** Parser CSV di server (M). Selesai: `server/csvImport.ts`, 14 tes unit. Modul baru, misalnya `server/csvImport.ts`. Membaca format satu kolom (kode, paket diambil dari pilihan form) dan dua kolom (`paket,kode`), header opsional, BOM UTF-8 diabaikan. Setiap baris bermasalah dicatat dengan nomornya: kosong, lebih dari 64 karakter, karakter kontrol, paket tidak dikenal. Batas 5.000 kode per unggah. Selesai kalau ada tes unit untuk setiap jenis baris bermasalah.
- [x] **1.2** Endpoint pratinjau dan simpan (M). Selesai: `/api/admin/codes/preview` dan `/import`, tes integrasi dan MySQL. `POST /api/admin/codes/preview` tidak menyimpan apa pun dan mengembalikan jumlah baris terbaca, akan disimpan, ganda (di dalam file maupun di database, termasuk paket lain), dan tidak valid, beserta daftar baris bermasalah. `CodeStore` butuh method baru untuk mengecek kode yang sudah ada (di `MysqlStore` dan `MemoryStore`). Endpoint simpan menerima kode untuk beberapa paket sekaligus dalam satu transaksi. Selesai kalau ada tes integrasi untuk pratinjau dan simpan, termasuk kasus kode yang sudah ada di paket lain.
- [x] **1.3** UI unggah CSV (M). Selesai, dengan deviasi: unggah memakai input file Vuetify, belum area seret-lepas khusus. Area seret-lepas `.csv`, info nama dan ukuran file dengan tombol Ganti, textarea tempel, tombol "Periksa file" dan "Simpan N kode", serta panel "Pratinjau sebelum disimpan" sesuai Figma. Selesai kalau alur unggah, periksa, dan simpan berjalan di browser dengan file contoh 100 baris.

### Fase 2. Tema dan token

Dikerjakan sebelum perombakan layar supaya styling tidak dikerjakan dua kali.

- [ ] **2.1** Ganti warna sementara di `src/plugins/vuetify.ts` (S). Sumbernya `skolla-design-tokens` atau nilai dari Figma, tergantung keputusan nomor 3 di bawah. Atur juga radius, default komponen (label di atas field), dan latar. Selesai kalau semua layar memakai token baru tanpa warna hardcode di komponen.

### Fase 3. Layar admin sesuai Figma

- [x] **3.1** Layout admin (M). Komponen layout dengan sidebar dan top bar, dipecah menjadi rute `/admin` (Ringkasan), `/admin/input-kode`, dan `/admin/klaim`. Guard login di `src/router.ts` berlaku untuk ketiganya, tombol Keluar pindah ke sidebar.
- [x] **3.2** Ringkasan (M). Empat kartu KPI, banner untuk paket yang habis dengan tautan ke Input Kode, chip status per paket, dan donut Terpakai vs Sisa.
- [x] **3.3** Input Kode, mode tempel (S). Panel "Aturan input", tombol Batal, dan tautan ke mode CSV dari Fase 1.
- [x] **3.4** Daftar Klaim (S). Judul dengan jumlah klaim, tombol "Unduh CSV" bergaris tepi, chip paket, paginasi sesuai Figma.
- [x] **3.5** Login admin (S). Kartu di tengah, wordmark, label "Kata sandi", catatan sesi 12 jam.

### Fase 4. Layar siswa sesuai Figma

Figma untuk layar siswa dibuat dalam versi mobile 390 px, sedangkan PRD menunda penyesuaian mobile-first ke rilis berikutnya. Usulan: pakai susunan Figma sebagai kolom tunggal selebar kira-kira 480 px di tengah layar, sehingga tampilannya wajar di laptop dan ponsel sekaligus.

- [x] **4.1** Form klaim (S). Label di atas kolom dan catatan kaki sudah sesuai Figma. Header dari PageShell sudah ada. Header wordmark, label di atas field dengan tanda wajib, catatan kaki.
- [x] **4.2** Pesan email sudah klaim (S). Server mengirim `fields.email` pada respons `ALREADY_CLAIMED` agar pesan tampil di bawah field email. Tambahkan tes integrasi untuk bentuk respons ini.
- [~] **4.3** Kartu kode tampil (S). Gaya sudah sesuai Figma. Peringatan sebelum menutup tab (keputusan 9) belum. Ikon sukses, chip paket, kotak kode, tombol Salin bergaris tepi, peringatan kuning. Opsional: peringatan `beforeunload` kalau siswa menutup tab sebelum menyalin (lihat keputusan nomor 9).

### Fase 5. Captcha (PRD: Must)

- [ ] **5.1** Pasang captcha di form siswa dan verifikasi tokennya di server sebelum `store.claim` dipanggil (M). Kunci rahasia hanya lewat `.env`. Tes memakai mock verifikasi. Diblokir oleh keputusan nomor 2.

### Fase 6. Persiapan rilis

- [ ] **6.1** Teks persetujuan data dari legal, termasuk persetujuan orang tua untuk SD dan SMP bila diwajibkan.
- [ ] **6.2** Audit keamanan (subagent `security-auditor`) dan `npm audit`.
- [ ] **6.3** Deploy ke hosting yang dipilih, lalu jalankan migrasi produksi dan masukkan 700 kode.
- [ ] **6.4** Uji internal sesuai PRD (fase 1 roll out), lalu soft launch.

## Keputusan yang dibutuhkan dari PM

0. **Batas login admin.** DIPUTUSKAN: dihapus. Ini membatalkan requirement PRD "Percobaan login dibatasi per alamat IP", jadi PRD perlu diperbarui.
1. **Slug paket di CSV.** DIAMBIL SEMENTARA: hanya slug resmi (`snbt-sma-12`), sesuai usulan di bawah. Contoh di Figma (`snbt-12`) perlu diubah. Menunggu konfirmasi PM. Contoh di Figma memakai `snbt-12`, sedangkan slug di `server/packages.ts` adalah `snbt-sma-12`. Usulan: wajib slug resmi, dan pesan galat menyebut daftar slug yang valid. Alternatifnya menerima alias pendek.
2. **Penyedia captcha.** Pilihan umum: Cloudflare Turnstile, Google reCAPTCHA, atau hCaptcha. Harga dan syarat pakainya perlu dicek ke situs resmi masing-masing karena bisa berubah.
3. **Sumber warna.** Apakah warna di Figma sudah sama dengan `skolla-design-tokens`? Kalau belum, mana yang dipakai?
4. **Definisi "Paket Perlu Perhatian" dan "Hampir habis".** Kode sekarang memakai sisa 10 atau kurang untuk "Hampir habis". Figma menghitung 2 paket perlu perhatian (satu habis, satu sisa 9), jadi tampaknya habis ditambah hampir habis.
5. **Email di PRD.** Bagian Roll Out Plan masih menyebut "pengiriman email" dan "email terkirim", padahal Q&A memutuskan kode hanya tampil di layar. PRD perlu diselaraskan.
6. **Persetujuan orang tua dan teks legal** (masih terbuka di PRD).
7. **Batas waktu kampanye** (masih terbuka di PRD). Kalau ada, perlu tampilan penutupan.
8. **Hosting produksi.** Sudah ada `Dockerfile` dan `scripts/deploy.sh`, tetapi tujuannya belum ditentukan.
9. **Peringatan sebelum menutup tab** pada layar kode (Fase 4.3): dipasang atau cukup teks peringatan.
10. **Branch utama:** `main` atau `master`.

## Risiko diterima

Email tidak diverifikasi, jadi email palsu bisa menghabiskan stok. Mitigasi saat ini rate limit per IP. Mitigasi berikutnya captcha (Fase 5).

## Siklus tiap tugas

1. Mulai dari working tree bersih.
2. Satu tugas per giliran, sebut file dan perilaku yang diharapkan.
3. Fitur baru datang dengan tesnya. Bug diawali tes yang gagal.
4. `npm run typecheck` dan `npm test` lolos, lalu commit dengan pesan yang menjelaskan apa dan kenapa.
5. Aturan bisnis di `CLAUDE.md` tidak diubah tanpa persetujuan PM.

## Catatan sesi

- 2026-12-04: PRD dan Figma dibaca, kode diaudit, rencana ini disusun. Tes belum bisa dijalankan karena `node_modules` belum terpasang.
- 2026-12-04: Fase 1 selesai (1.1 sampai 1.3). Slug paket diambil sementara: hanya slug resmi. Proxy Vite dibuat mengikuti PORT di .env.
- 2026-12-04: Tugas 0.3 selesai, 32 tes lolos dengan MySQL nyata.
- 2026-12-04: Fase 3 selesai (3.1 sampai 3.5), diverifikasi dengan screenshot viewport. Batas login admin dihapus atas keputusan PM. Tugas 4.1 dan 4.3 sebagian.
- 2026-12-04: Tugas 0.1 selesai. Tugas 0.2 tertahan oleh hook secret-scan (lihat di atas). Tugas 0.3 tertahan karena kredensial MySQL. Fase 1 dan 2 belum dimulai, menunggu keputusan 1 dan 3.

## Mulai dari mana di sesi berikutnya

1. Putuskan hook `secret-scan.sh` (ubah pola atau izinkan nama variabel), lalu commit tugas 0.2.
2. Sediakan `TEST_DATABASE_URL` untuk tugas 0.3.
3. Setelah keputusan 1 (slug CSV) dan 3 (warna) dijawab, lanjut Fase 1 dan 2.
