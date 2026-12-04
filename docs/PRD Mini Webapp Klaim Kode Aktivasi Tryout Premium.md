# PRD: Mini Webapp Klaim Kode Aktivasi Tryout Premium

Dec 4, 2026 · @RJ

## Informasi Dokumen

| Field | Isi |
| --- | --- |
| Target Release | \[TBD\] |
| Epic | \[TBD\] |
| Document Status | Draft |
| Created Date | 4 Desember 2026 |
| Updated Date | 4 Desember 2026 |
| Product Owner | \[TBD\] |
| Project Lead | \[TBD\] |
| Product Designer | \[TBD\] |
| Product Discovery Lead | \[TBD\] |
| PMO Tech | \[TBD\] |
| Tech Lead | \[TBD\] |
| QA | \[TBD\] |

**Benchmark**: \[TBD\]

## Background

Tim Public Relation perlu membagikan kode aktivasi Skolla Apps sebagai reward kepada lead siswa. Reward-nya berupa Tryout Premium dengan tiga tipe: TKA, SNBT, dan SNBP. Kode untuk ketiga tipe itu sudah tersedia, dan setiap kode hanya boleh dipakai oleh satu email.

Saat ini belum ada alat yang mencocokkan siswa dengan kode secara otomatis dan menjaga aturan satu kode satu email. Kalau pembagian dilakukan manual, ada risiko kode terkirim dua kali, kode untuk tipe yang salah, atau siswa yang sama mengambil lebih dari satu kode. Karena itu dibutuhkan mini webapp: siswa mengisi data dan memilih reward, lalu sistem memberikan kode yang sesuai.

Sasaran siswa mencakup kelas 6 SD, kelas 9 SMP, serta kelas 10, 11, dan 12 SMA. Tersedia tujuh paket dengan masing-masing 100 kode, jadi total 700 kode. Jumlah lead yang akan masuk belum diketahui: \[TBD, perlu data dari tim PR\].

## Objectives

- Siswa mendapatkan kode aktivasi sesuai tipe Tryout Premium yang dipilih, tanpa perantara tim PR.
- Setiap kode hanya terpasang ke satu email, dan kode yang sudah terpasang tidak pernah diberikan lagi.
- Tim PR dapat memantau berapa kode yang sudah terbagi dan berapa yang tersisa per tipe, sehingga tidak perlu menghitung manual.
- Data siswa yang masuk (nama, email, kelas, pilihan reward) tersimpan rapi dan dapat dipakai tim PR untuk tindak lanjut.

## Definition

- **Reward**: Tryout Premium di Skolla Apps, dibagikan dalam bentuk kode aktivasi.
- **Tipe reward**: TKA, SNBT, atau SNBP. Siswa memilih satu paket sesuai kelasnya saat mengisi form.
- **Kode aktivasi**: kode yang sudah ada di Skolla, dimasukkan siswa ke Skolla Apps untuk membuka Tryout Premium.
- **Pool kode**: kumpulan kode per tipe reward yang belum terpasang ke email mana pun.
- **Terpasang**: status kode yang sudah dipasangkan dengan satu email. Kode berstatus terpasang tidak masuk pool dan tidak bisa dipakai lagi.
- **Klaim**: satu kali pengiriman form yang berhasil, yaitu siswa mendapat satu kode.

**Paket reward dan stok kode**

| Paket | Kelas | Jumlah kode |
| --- | --- | --- |
| Tryout SNBT | 11 SMA | 100 |
| Tryout SNBT | 12 SMA | 100 |
| Analisis SNBP | 10 SMA | 100 |
| Analisis SNBP | 11 SMA | 100 |
| Analisis SNBP | 12 SMA | 100 |
| Tryout TKA | 9 SMP | 100 |
| Tryout TKA | 6 SD | 100 |

## Success Metrics

| Company Key Results | Metrics |
| --- | --- |
| \[TBD, perlu KR terkait akuisisi atau aktivasi pengguna Skolla Apps dari tim\] | Kode terbagi: jumlah kode terpasang dibagi total kode, per tipe. Target: \[TBD\] |
| \[TBD\] | Aktivasi: persen kode terbagi yang benar-benar diaktivasi di Skolla Apps. Baseline: \[perlu diukur\], target: \[TBD\] |
| Guardrail | Kode yang terpasang ke lebih dari satu email: harus 0 |
| Guardrail | Siswa yang menerima kode dengan tipe berbeda dari pilihannya: harus 0 |

## Customer Research

Belum ada riset khusus untuk webapp ini. PRD ini disusun dari permintaan tim PR dan aturan bisnis yang disampaikan langsung.

Sebelum rilis, ada dua hal yang perlu dicek cepat: apakah siswa SD dan SMP nyaman mengisi form sendiri atau biasanya dibantu orang tua, dan apakah email siswa di jenjang itu aktif dan sering dibuka. Keduanya memengaruhi desain form dan cara pengiriman kode.

## User Persona

- **Siswa**: kelas 6 SD, 9 SMP, atau 10 sampai 12 SMA yang menjadi lead Skolla. Ingin mendapat Tryout Premium dengan cara yang singkat dan jelas. Pain point: form yang panjang, kode yang tidak sampai, atau kode yang ternyata sudah terpakai.
- **Tim PR (admin)**: menjalankan kampanye pembagian reward. Perlu tahu sisa kode per tipe, siapa yang sudah klaim, dan tidak mau mengecek kode satu per satu.
- **Orang tua**: untuk siswa jenjang SD dan SMP, kemungkinan ikut mendampingi atau memberi izin. Perlu dikonfirmasi apakah mereka perlu muncul di alur ini (lihat Questions & Answers).

## Product Requirements

| Requirements | User Story | Priority | Notes |
| --- | --- | --- | --- |
| Form klaim dengan empat isian: nama, email, kelas, pilihan reward | Sebagai siswa, saya ingin mengisi data singkat dan memilih reward, sehingga saya bisa mendapat kode aktivasi. | M | Semua isian wajib. Kelas: 6 SD, 9 SMP, 10, 11, 12 SMA. Pilihan reward hanya menampilkan paket yang tersedia untuk kelas terpilih. Validasi format email. |
| Pemberian kode otomatis sesuai tipe reward yang dipilih | Sebagai siswa, saya ingin menerima kode untuk tipe yang saya pilih, sehingga saya bisa langsung memakainya di Skolla Apps. | M | Ambil satu kode dari pool tipe terpilih. Proses harus atomik: dua pengiriman bersamaan tidak boleh mendapat kode yang sama. |
| Satu kode hanya untuk satu email | Sebagai tim PR, saya ingin tiap kode terpasang ke satu email saja, sehingga tidak ada kode yang terpakai ganda. | M | Kode yang sudah terpasang berstatus terpasang, keluar dari pool, dan tidak pernah dikeluarkan lagi. |
| Satu email hanya bisa klaim satu kali | Sebagai tim PR, saya ingin mencegah satu email mengambil banyak kode, sehingga stok terbagi adil. | M | Email dinormalkan (huruf kecil, spasi dipangkas) sebelum dicek. Email yang sudah klaim mendapat pesan sopan tanpa kode baru. Satu email satu kode secara total, apa pun paketnya. |
| Kode ditampilkan di layar satu kali setelah submit | Sebagai siswa, saya ingin langsung melihat kode setelah submit, sehingga saya bisa menyalinnya ke Skolla Apps. | M | Kode muncul sekali. Setelah halaman ditutup atau dimuat ulang, kode tidak ditampilkan lagi. Sediakan tombol salin dan peringatan agar kode disalin sebelum halaman ditutup. |
| Penanganan stok habis per tipe | Sebagai siswa, saya ingin tahu kalau reward yang saya pilih sudah habis, sehingga saya bisa memilih tipe lain. | M | Tipe yang pool-nya kosong tidak bisa dipilih atau menampilkan pesan stok habis. Tidak ada kode yang dikirim. |
| Aturan kelas untuk tiap tipe reward | Sebagai tim PR, saya ingin tipe reward yang tampil sesuai kelas siswa, sehingga siswa tidak memilih tipe yang tidak relevan. | M | Kelas 6 SD dan 9 SMP: TKA. Kelas 10: SNBP. Kelas 11 dan 12: SNBT dan SNBP. |
| Persetujuan penggunaan data pribadi | Sebagai siswa atau orang tua, saya ingin tahu data saya dipakai untuk apa, sehingga saya bisa memutuskan untuk melanjutkan. | M | Checkbox wajib sebelum submit. Teks persetujuan dari tim legal. \[TBD\] |
| Admin: input kode per paket | Sebagai admin, saya ingin memasukkan kode ke tiap paket, sehingga webapp siap dipakai. | M | Tempel daftar kode (satu kode per baris) untuk satu paket. Kode ganda ditolak. Perlu login admin. |
| Admin: login untuk mengakses halaman admin | Sebagai tim PR, saya ingin halaman admin hanya bisa dibuka dengan login, sehingga data siswa dan stok kode tidak terlihat orang lain. | M | Satu akun admin (username dan kata sandi) dari konfigurasi server, bukan dari database. Semua halaman dan endpoint admin wajib login; tanpa login diarahkan ke halaman login. Sesi berakhir otomatis setelah 12 jam dan ada tombol keluar. Percobaan login dibatasi per alamat IP. Kata sandi tidak boleh ada di kode atau log. |
| Admin: input kode akun lewat file CSV | Sebagai admin, saya ingin mengunggah file CSV berisi kode aktivasi, sehingga ratusan kode masuk sekaligus tanpa tempel satu per satu. | M | Unggah file .csv (UTF-8) atau tempel isinya. Format: satu kolom kode untuk paket yang dipilih di form, atau dua kolom paket dan kode agar semua paket masuk dalam satu file. Baris header boleh ada. Tampilkan pratinjau jumlah kode sebelum disimpan. Maksimal 5.000 kode per unggah dan 64 karakter per kode. Kode yang sudah ada di sistem (termasuk di paket lain) dilewati; baris kosong, terlalu panjang, atau paket tidak dikenal ditolak dengan nomor barisnya. Hasil menampilkan jumlah tersimpan, ganda, dan tidak valid. Perlu login admin. |
| Perlindungan dari pengiriman massal | Sebagai tim PR, saya ingin form tidak bisa dibanjiri bot, sehingga stok kode tidak habis oleh pihak yang tidak berhak. | M | Captcha dan batas jumlah kiriman per alamat IP. Penting karena kode tampil di layar tanpa verifikasi email, sehingga email palsu bisa menghabiskan stok. |
| Admin: monitoring kode terpakai dan sisa per paket | Sebagai tim PR, saya ingin melihat sisa kode dan daftar siswa yang sudah klaim, sehingga saya bisa memantau kampanye. | M | Tampilkan total, terpakai, dan sisa per paket, serta daftar klaim (nama, email, kelas, paket, kode, waktu). Unduh CSV. |
| Verifikasi email sebelum kode dikirim | Sebagai tim PR, saya ingin memastikan email benar milik siswa, sehingga kode tidak sia-sia. | C | Tautan konfirmasi lewat email. Menambah satu langkah untuk siswa. |
| Kirim ulang kode ke email yang sama | Sebagai siswa, saya ingin meminta kode dikirim ulang kalau email tidak masuk, sehingga saya tidak kehilangan reward. | C | Cadangan kalau siswa lupa menyalin kode yang tampil satu kali. Butuh pengiriman email. Kode yang dikirim tetap kode yang sama, bukan kode baru. |
| Pelacakan aktivasi dari Skolla Apps ke webapp | Sebagai tim PR, saya ingin tahu kode mana yang sudah diaktivasi, sehingga saya bisa mengukur hasil kampanye. | W | Butuh integrasi dengan sistem Skolla Apps. Tidak dikerjakan di rilis ini. |
| Reward selain Tryout Premium | Sebagai tim PR, saya ingin menambah jenis reward lain, sehingga kampanye bisa berkembang. | W | Di luar kebutuhan saat ini. |

Priority:

- **M (Must Have)**: Non-negotiable product needs that are mandatory for the team
- **S (Should Have)**: Important initiatives that are not vital, but add significant value
- **C (Could Have)**: Nice to have initiatives that will have a small impact if left out
- **W (Will Not Have)**: Initiatives that are not priority for this specific time frame

## Milestones / Roll Out Plan

| Fase | Scope | Kriteria lanjut | Target |
| --- | --- | --- | --- |
| 1. Internal testing | Form, pemberian kode, aturan satu kode satu email, pengiriman email. Dites tim internal dengan email sendiri dan kode uji. | Semua requirement Must Have lolos QA, termasuk uji kiriman bersamaan. | \[TBD\] |
| 2. Soft launch | Dibuka ke sebagian kecil lead siswa. | Tidak ada kode ganda, tidak ada kode salah tipe, email terkirim ke hampir semua pendaftar. | \[TBD\] |
| 3. Rilis penuh | Dibuka ke seluruh lead siswa sesuai kampanye PR. | Kampanye selesai atau stok kode habis. | \[TBD\] |

## User Flow & Design

&#91;embedded content: alur klaim kode · 2 pengecekan, 3 hasil\]

Siswa mengisi form, lalu sistem mengecek email dan stok sebelum menampilkan kode di layar satu kali. Email yang sudah pernah klaim dan paket yang stoknya habis tidak mendapat kode.

Alur admin: tim PR membuka halaman admin dan login. Di tab Input Kode, admin memilih paket lalu mengunggah file CSV atau menempel kode, memeriksa pratinjau jumlahnya, dan menyimpan. Tab Ringkasan dan Daftar Klaim menampilkan stok, kode terpakai, dan siswa yang sudah klaim.

Link desain: [Figma, UI webapp klaim reward](https://www.figma.com/design/HfVgNYrD4Uzem3wYBCquqZ/Untitled). Layar siswa (versi mobile, acuan untuk rilis berikutnya): Form Klaim, Kode Tampil, Email Sudah Klaim. Layar admin (desktop): Login, Ringkasan, Input Kode, Input Kode (CSV), Daftar Klaim. Wordmark Skolla masih placeholder sampai logo resmi dipasang.

## Questions & Answers

| Questions | Answers | Date Answered |
| --- | --- | --- |
| Maksud "tidak perlu tampil setelah siswa submit": kode tidak ditampilkan di layar dan hanya dikirim lewat email, atau kode yang sudah terpasang tidak muncul lagi di sistem? Draft ini mengasumsikan yang pertama, dan kode terpasang otomatis keluar dari pool. | Kode ditampilkan di layar setelah submit, hanya satu kali. Setelah itu kode tidak muncul lagi. (4 Des 2026) |  |
| Satu email boleh klaim satu kode secara total, atau satu kode per tipe (TKA, SNBT, SNBP)? Draft ini mengasumsikan satu kode total. | Satu email satu kode secara total, apa pun paketnya. (4 Des 2026) |  |
| Tipe reward mana yang dibuka untuk kelas mana? Misalnya apakah SNBP dan SNBT juga terbuka untuk kelas 6 SD dan 9 SMP, atau ada pemetaan per jenjang? | Mengikuti paket: kelas 6 SD dan 9 SMP dapat TKA, kelas 10 SNBP, kelas 11 dan 12 SNBT dan SNBP. (4 Des 2026) |  |
| Berapa jumlah kode per tipe, dan berapa perkiraan jumlah lead yang akan klaim? | Tujuh paket, masing-masing 100 kode, total 700. Jumlah lead belum diketahui. (4 Des 2026) |  |
| Siswa SD dan SMP masih di bawah 18 tahun. Apakah perlu persetujuan orang tua di form, dan teks persetujuan data apa yang dipakai? Perlu dicek ke tim legal dan tim kepatuhan UU PDP. | \[open\] |  |
| Kalau siswa menutup halaman sebelum menyalin kode, bagaimana penanganannya? Draft ini menyediakan tombol salin dan peringatan, tanpa pengiriman email. | \[open\] |  |
| Apakah ada batas waktu kampanye, sehingga kode yang belum terbagi perlu ditutup pada tanggal tertentu? | \[open\] |  |
| Apakah tim PR butuh halaman admin sejak rilis pertama, atau cukup ekspor data dari database? | Ya, admin view untuk input kode dan monitoring masuk rilis pertama. (4 Des 2026) |  |

## Out of Scope

- Pelacakan aktivasi kode di Skolla Apps dan integrasi dengan sistem Skolla Apps.
- Reward selain Tryout Premium TKA, SNBT, dan SNBP.
- Pembuatan kode baru. Webapp hanya membagikan kode yang sudah ada.
- Pembayaran, login siswa, dan akun siswa di webapp ini.
- Aplikasi mobile. Webapp cukup berupa halaman web yang nyaman dibuka di ponsel.
- Tampilan mobile-first. Rilis ini berupa webapp biasa dan bukan PWA; penyesuaian tampilan untuk ponsel dikerjakan di rilis berikutnya.

## Roll Out Approval

- [ ] QA
- [ ] Tech Lead
- [ ] PMO Tech
- [ ] Product Discovery Lead
- [ ] CTO
