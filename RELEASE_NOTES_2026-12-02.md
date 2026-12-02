# Release Notes Skolla BSC & OKR Suite
**Versi:** Release 1.9.1 (usulan, sesuaikan dengan penomoran rilis)
**Tanggal:** 2 Desember 2026
**Fokus:** Perbaikan daftar Persetujuan Task untuk Leader, dan penyelarasan kolom departemen pada Master KPI dengan database (memperbaiki error di Laporan Capaian Sprint)

---

## 0. Perbaikan Error "kpi.department does not exist" di Laporan Capaian Sprint

Halaman Laporan Capaian Sprint menampilkan error `The column skolla_okr.kpi.department does not exist in the current database`. Penyebabnya, database sudah memakai kolom `kpi.department_id` (hasil `migrate_kpi_department_fk.sql`, yang juga membuang kolom lama `department`), sedangkan kode di server masih membaca `kpi.department`.

Kode sekarang disesuaikan dengan struktur database yang baru. Master KPI terhubung ke departemen lewat `department_id` (FK ke tabel `department`), dan `NULL` berarti KPI berlaku untuk semua departemen.

**Tidak ada perubahan untuk pengguna.** API tetap mengirim dan menerima kode departemen (misalnya `B2C`) atau `ALL`, jadi halaman KPI, KpiSelector, dan Laporan Sprint tidak perlu diubah.

**Perubahan perilaku yang kecil:** membuat atau mengimpor KPI dengan kode departemen yang tidak ada di tabel `department` sekarang ditolak (HTTP 400, atau baris error pada bulk upload). Sebelumnya teks bebas apa pun tersimpan begitu saja.

**Detail teknis:**
- `backend/src/prisma/schema.prisma`: `Kpi.department` diganti `departmentId` ditambah relasi `departmentRel`. `Department` mendapat relasi balik `kpis`.
- `backend/src/utils/kpiDepartment.ts` (baru): `resolveKpiDepartmentId` (kode ke id) dan `toKpiDto` (mengembalikan field `department`).
- `backend/src/controllers/kpi.controller.ts`: filter, create, update, dan bulk upload.
- `backend/src/services/sprint.service.ts`: include KPI dan pemetaan departemen pada laporan sprint.
- `backend/scripts/seed_cascade_test_data.ts`: seed memakai `departmentRel.connect`.

---

## 1. Leader Kini Melihat Update Task dari Seluruh Anggota Timnya

Sebelumnya, halaman Persetujuan Task milik Leader hanya menampilkan update task yang inisiatifnya berasal dari tim Leader itu sendiri. Akibatnya, jika seorang anggota tim mengerjakan task di inisiatif tim lain, update-nya tidak muncul di antrean siapa pun. Leader tim si pengirim tetap menerima notifikasi "Ada Update Task Menunggu Persetujuan", tetapi saat membuka halaman Persetujuan, item itu tidak ada.

Kasus nyatanya terjadi pada tim Operation. Leader tim Education & Academic membuat task di inisiatif timnya, lalu menugaskannya ke anggota Operation. Update dari anggota Operation itu tertahan karena inisiatifnya milik tim Education, sehingga Leader Operation tidak dapat menyetujuinya.

Sekarang antrean Leader memakai satu syarat: update dikirim oleh anggota tim Leader (role Team). Tim pemilik inisiatif tidak lagi menjadi penyaring.

**Yang tidak berubah:**
- Leader tetap hanya melihat update dari anggota timnya sendiri. Update milik tim lain tidak ikut tampil.
- Task lintas departemen tetap memakai jalur sendiri, yaitu baru dapat disetujui setelah card berstatus Closed.
- Pengecekan hak Approve dan Reject sudah memakai asal pengirim sejak sebelumnya, jadi tidak diubah.
- Antrean Manager, C-Level, dan Admin tidak diubah.

**Detail teknis:**
- Perubahan ada di `getPendingInitiativeUpdates` pada `backend/src/controllers/initiative.controller.ts`, tepatnya kondisi task internal pada cabang `role === "LEADER"`.
- Syarat `initiative.teamId` dihapus dari kondisi itu, dan filter `submittedBy` tetap dipertahankan.

---

## Hasil Uji

Uji dilakukan pada database lokal dengan akun Leader tim Operation, memakai Playwright.

| Pengecekan | Sebelum | Sesudah |
|---|---|---|
| Item pending yang dikembalikan API untuk Leader Operation | 0 | 4 |
| Item tampil di halaman Persetujuan Task | tidak | ya (Eka 1 item, Paramita 3 item) |
| Tombol Approve dan Reject | tidak ada | ada di keempat item |

Tombol Approve belum diklik pada uji ini, karena akan mengubah data. Alur persetujuan sampai selesai belum dibuktikan lewat UI. Mohon dicek setelah deploy pada satu item.

---

## Catatan Deploy

**Perubahan database: ada satu script, `migrate_kpi_department_fk.sql`.**
- Script ini idempotent (aman dijalankan berulang), dan memastikan struktur `kpi.department_id` yang dibutuhkan kode baru.
- Kemungkinan besar script ini **sudah pernah dijalankan** di database server, karena error di atas hanya muncul jika kolom `department` sudah hilang. Meski begitu, jalankan lagi lewat DBeaver (Langkah 1 `deployment_guide.md`) untuk memastikan. Jika sudah terpasang, hasilnya `SELECT 1` dan tidak mengubah apa pun.
- Pada keluaran script, `unmapped_kpi_rows` harus bernilai **0**.
- Tidak ada migrasi Prisma baru, jadi `prisma migrate deploy` saat container start tidak melakukan perubahan.
- Urutan: jalankan SQL dulu, lalu deploy kode. Kode baru membutuhkan kolom `department_id`, dan kode lama membutuhkan kolom `department`. Keduanya tidak boleh tertukar.

**Berkas yang diunggah lewat FileZilla** (ke `/mnt/vdb/dashssc/bsc/`):
- `backend/src/` (menimpa folder yang sama di server). File yang berubah: `controllers/initiative.controller.ts`, `controllers/kpi.controller.ts`, `services/sprint.service.ts`, `prisma/schema.prisma`, dan `utils/kpiDepartment.ts` (baru).
- Frontend tidak berubah pada rilis ini.
- Docker menjalankan `prisma generate` saat build, jadi client Prisma baru terbentuk otomatis.

Jika Release 1.9 (1 Desember 2026) belum ter-deploy, unggah juga `frontend/app/` dan berkas pendukung sesuai `RELEASE_NOTES_2026-12-01.md`. Saya tidak dapat memastikan status deploy rilis itu dari repositori, jadi ini perlu dicek.

**Perintah di server (Termius):**
```bash
cd /mnt/vdb/dashssc/bsc
docker compose down
docker compose up --build -d
```

**Verifikasi setelah deploy:**
1. Login sebagai Leader tim Operation, buka halaman Persetujuan Task, lalu pastikan antreannya terisi (di data lokal ada 4 item dari Eka dan Paramita).
2. Setujui satu update. Pastikan status task dan progress inisiatif ikut ter-update.
3. Login sebagai Leader tim lain, lalu pastikan antreannya tidak memuat update milik tim Operation.
4. Buka Laporan Capaian Sprint, lalu pastikan banner error hilang dan tab Capaian per Master KPI terisi (pilih Sprint Oktober 2026 jika sprint aktif belum punya KPI terkait).
5. Buka halaman Admin KPI, tambah satu KPI uji dengan departemen tertentu, lalu pastikan departemennya tampil benar. Nonaktifkan KPI uji itu setelahnya.
6. Buka form inisiatif dan pastikan KpiSelector menampilkan departemen tiap KPI.

**Rollback:** kembalikan berkas `backend/src/` ke versi sebelumnya, lalu jalankan `docker compose up --build -d`. Catatan penting: kode lama membutuhkan kolom `kpi.department`, yang sudah tidak ada di database. Jika rollback dilakukan, kolom itu harus dipasang lagi lebih dulu, jadi jangan rollback kode tanpa itu. Rilis ini tidak membuang kolom apa pun.

---

## Hasil Uji Perbaikan KPI

Diuji pada database lokal (yang sudah bertabel `department_id`) dengan akun Leader tim Operation.

| Pengecekan | Hasil |
|---|---|
| `tsc --noEmit` | Bersih (sebelumnya 2 error tipe di `sprint.service.ts`) |
| `GET /api/kpis` | 200, 100 KPI, semua membawa kode departemen, tidak ada field `departmentRel` yang bocor |
| `GET /api/kpis?department=TECHOPS` | 200, 13 KPI, semuanya TECHOPS |
| Halaman Laporan Capaian Sprint | Terbuka tanpa banner error |
| Laporan Sprint Oktober 2026 (data berisi KPI) | 41 KPI, kode departemen terpetakan benar. Dengan filter TECHOPS: 33 KPI (13 TECHOPS dan 20 EDUCATION yang terkait inisiatif dan task di sprint itu) |

**Belum diuji:**
- Create, update, dan bulk upload KPI belum dijalankan, karena mengubah data. Logikanya baru lolos pengecekan tipe.
- Beberapa endpoint inisiatif dan Key Result memakai `kpi: true`, sehingga objek KPI-nya kini membawa `departmentId` dan tidak lagi membawa `department`. Dari pembacaan kode, KpiSelector memakai daftar master KPI sebagai cadangan, tetapi tampilan itu belum saya buka langsung.
- Hasil uji ini dari database lokal. Struktur database server perlu dicek di DBeaver.

---

## Temuan Data yang Perlu Dicek Terpisah

Dua hal ini tidak diubah oleh rilis ini, tetapi muncul saat investigasi:
- Tim **Education & Academic** tidak punya `leaderId` (kosong), padahal Zukhrini berperan LEADER di tim itu.
- Pemilik (PIC) inisiatif "Dokumen TO TKA SD dan SMP" adalah Abdul Majid (Operation), dan inisiatif "Last Mile 2026" dipegang Ridwan (Operation), padahal keduanya milik tim Education.

Keduanya mungkin disengaja, mungkin juga sisa dari penugasan lintas tim. Perlu keputusan dari pemilik proses.

Filter antrean untuk **update inisiatif** (bukan task) pada cabang Leader memakai pola syarat yang sama dengan yang diperbaiki di sini. Belum dicek apakah kasus serupa juga terjadi di sana.
