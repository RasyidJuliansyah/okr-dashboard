# Release Notes Skolla BSC & OKR Suite
**Versi:** Release 1.9 (usulan, sesuaikan dengan penomoran rilis)
**Tanggal:** 1 Desember 2026
**Fokus:** Cara hitung capaian member berdasarkan jenis card, dan rincian per jenis card di halaman Capaian Member

---

## 1. Capaian Member Dihitung per Jenis Card

Capaian member sekarang dihitung dari tiga jenis card yang dinilai terpisah: **Inisiatif**, **Task Pribadi/Assign**, dan **Task Lintas Departemen**. Rata-rata progress dihitung dulu per jenis, lalu ketiganya digabung dengan bobot yang sama (1 : 1 : 1). Jenis yang belum punya card tidak ikut dihitung, jadi member tanpa task lintas departemen tidak kena penalti.

Sebelumnya semua card dicampur dalam satu rata-rata, dengan Inisiatif berbobot 2 dan Task berbobot 1. Task lintas departemen ikut masuk ke Task biasa.

**Dampak ke angka:** capaian beberapa member akan bergeser dibanding perhitungan lama. Contoh hitungan: member dengan 1 Inisiatif di 100% dan 4 Task di 50% sebelumnya mendapat 66,7%. Dengan cara baru, hasilnya 75% (rata-rata dari 100% dan 50%).

**Detail teknis:**
- Logika baru ada di `backend/src/utils/memberScore.ts` (`computeMemberScore`, `classifyTask`, `CARD_TYPE_WEIGHTS`).
- Bobot per jenis card sementara ditulis tetap di kode. Kalau nanti perlu diatur dari admin, nilainya bisa dipindah ke database tanpa mengubah fungsi hitungnya.
- Dipakai di `getMemberProgress` (`backend/src/controllers/initiative.controller.ts`) dan saat sprint ditutup (`closeAndRolloverSprint` di `backend/src/services/sprint.service.ts`).
- Task dengan `isCrossDept` selalu masuk Lintas Departemen, walaupun punya parent Inisiatif.

---

## 2. Rincian per Jenis Card di Halaman Capaian Member

Di kartu tiap member, ringkasan lama (Inisiatif dan Task saja) diganti rincian tiga baris. Tiap baris menampilkan jumlah card, bobot, dan rata-rata progress jenis itu. Jenis yang kosong ditampilkan abu-abu dengan tanda "–".

Perubahan lain di halaman yang sama:
- Teks ringkasan member kini menyebut jumlah Lintas Dept, misalnya "2 Inisiatif, 5 Task, 1 Lintas Dept".
- Badge di daftar card punya label baru **LINTAS DEPT** dengan warna sendiri, di samping INISIATIF dan TASK.
- Deskripsi halaman diperbarui supaya sesuai dengan cara hitung yang baru.

**Detail teknis:** `frontend/app/pages/member-achievement.vue`. Backend sekarang juga mengirim `typeBreakdown`, `crossDeptAchievementPct`, `totalCrossDeptCount`, dan `cardTypeWeights`.

---

## 3. Snapshot Sprint Menyimpan Rincian Jenis Card

Saat sprint ditutup, snapshot capaian member sekarang menyimpan rincian per jenis card (format versi 2). Riwayat sprint yang dibuka kemudian akan menampilkan rincian yang sama dengan saat sprint ditutup.

**Sprint yang ditutup sebelum rilis ini** tidak punya rincian tersebut. Halaman menampilkan catatan "Rincian per jenis card tidak tersedia untuk sprint yang ditutup sebelum fitur ini", dan angka capaiannya tetap memakai hasil hitung lama. Snapshot lama tidak dihitung ulang.

---

## Catatan
- Rilis ini tidak menambah atau mengubah tabel database lewat Prisma schema. Snapshot versi 2 disimpan di kolom JSON yang sudah ada (`detailsJson`).
- Angka capaian sprint berjalan dan sprint lama bisa tidak sebanding secara langsung, karena rumusnya berbeda.
