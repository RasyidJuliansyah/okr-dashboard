# Plan: Bobot 3 jenis card pada Capaian Task Member

Dokumen ini ditulis untuk dieksekusi oleh model AI lain. Ikuti langkahnya berurutan, dan jangan mengubah file di luar daftar **File yang diubah**. Nomor baris di dokumen ini adalah posisi pada 30 November 2026 dan bisa bergeser, jadi cari blok kodenya dengan potongan teks yang dikutip, bukan dengan nomor baris saja.

## Context

Kerjaan tiap employee terdiri dari 3 jenis card:
- **Inisiatif**
- **Task**, yaitu task pribadi atau task yang di-assign oleh level di atasnya
- **Task Lintas Departemen**

Saat ini capaian member dihitung per item dengan bobot hardcoded Inisiatif = 2 dan Task = 1, dan task lintas dept ikut masuk ke bucket Task. Akibatnya jenis yang card-nya paling banyak paling menentukan nilai, dan halaman Capaian Task Member tidak menampilkan kontribusi lintas dept.

Tujuannya: setiap jenis card punya bobot (sementara sama, 1:1:1), capaian member dihitung dari rata-rata per jenis yang digabung dengan bobot itu, dan halaman Capaian Task Member menampilkan rincian ketiga jenis.

## Keputusan yang sudah diambil user

1. **Bobot per jenis card.** Hitung rata-rata capaian tiap jenis lebih dulu, lalu gabungkan dengan bobot jenis. Jenis yang tidak punya card **tidak dihitung**, dan bobotnya dibagi ulang ke jenis yang ada.
2. Task dengan `isCrossDept = true` **selalu** masuk jenis Lintas Dept, termasuk yang punya parent inisiatif.
3. Bobot disimpan sebagai **konstanta di kode backend**. Belum ada UI admin dan belum ada perubahan DB.

Contoh perhitungan:

| Kasus | Inisiatif | Task | Lintas Dept | Hasil |
|---|---|---|---|---|
| A | 2 card, rata-rata 80 | 5 card, rata-rata 60 | 0 card | (80 + 60) / 2 = **70** |
| B | 1 card, 100 | 0 card | 2 card, rata-rata 50 | (100 + 50) / 2 = **75** |
| C | 1 card, 90 | 3 card, rata-rata 60 | 1 card, 30 | (90 + 60 + 30) / 3 = **60** |
| D | 0 card | 0 card | 0 card | **0** |

Sebagai pembanding, rumus lama untuk kasus A memberi (2×80×2 + 5×60×1) / (2×2 + 5×1) = 68,9.

## Peta kode saat ini

- **Perhitungan live:** `getMemberProgress` di `backend/src/controllers/initiative.controller.ts`.
  - Item inisiatif dibuat di blok `const processedInitiatives = filteredInitiatives.map(` (sekitar baris 556-587), dengan `const weightFactor = 2; // Inisiatif bobot = 2`.
  - Item task dibuat di blok `const processedTasks = filteredTasks.map(` (sekitar baris 592-633), dengan `const weightFactor = 1; // Task bobot = 1`. Item task sudah membawa `isCrossDept`.
  - Agregasi ada di blok `const allItems = [...processedInitiatives, ...processedTasks];` sampai `const taskAvg = ...` (sekitar baris 635-653). Sesudahnya ada `return { userId: user.id, ... }` dengan field `achievementPct`, `initiativeAchievementPct`, `taskAchievementPct`, `totalAssignedTasks`, `totalInitiativesCount`, `totalTasksCount`, `initiatives: allItems`.
- **Snapshot sprint CLOSED (baca):** fungsi yang sama, blok `if (targetSprint && targetSprint.status === "CLOSED")` (sekitar baris 337-396). Di blok `.map((s) => ({ ... }))`, ketiga persen diisi `s.totalScore`, dan `initiatives` diisi `detailsJson.initiatives` digabung `detailsJson.tasks`.
- **Snapshot sprint CLOSED (tulis):** `closeAndRolloverSprint` di `backend/src/services/sprint.service.ts`, blok `let iniWeightedSum = 0;` sampai `const detailsJson = { ... }` (sekitar baris 398-437). Bentuk `detailsJson` sekarang berupa **objek**, bukan array:
  ```ts
  { initiativeCount, initiatives: [{ id, title, status }], tasks: [{ id, title, target, current, baseline }] }
  ```
- **Persen per item:** `calculateProgressPercent` di `backend/src/utils/progress.ts`. Logika persen per item **tidak diubah**.
- **UI:** `frontend/app/pages/member-achievement.vue`.
  - Deskripsi halaman: `<p class="section-desc">` (sekitar baris 11-14).
  - Footer jumlah card: `<div class="task-count-label">` (sekitar baris 220-224).
  - Rincian persen: `<div class="breakdown-summary mb-3"` (sekitar baris 239-258).
  - Badge jenis item: `<span class="task-type-pill"` (sekitar baris 277-287).
- `Initiative.weight` dan `Task.weight` di DB **tidak dipakai** di perhitungan ini dan tidak disentuh.

## Langkah implementasi

### Langkah 1. Buat util bersama

Buat file baru `backend/src/utils/memberScore.ts` dengan isi berikut:

```ts
// Bobot per jenis card untuk capaian member.
// Sementara sama (1:1:1). Jika nanti perlu diatur admin, pindahkan nilai ini ke DB
// tanpa mengubah computeMemberScore.
export type CardType = "INITIATIVE" | "TASK" | "CROSS_DEPT";

export const CARD_TYPES: CardType[] = ["INITIATIVE", "TASK", "CROSS_DEPT"];

export const CARD_TYPE_WEIGHTS: Record<CardType, number> = {
  INITIATIVE: 1,
  TASK: 1,
  CROSS_DEPT: 1,
};

// Task lintas dept selalu masuk CROSS_DEPT, walaupun punya parent inisiatif.
export function classifyTask(task: { isCrossDept?: boolean | null }): CardType {
  return task.isCrossDept ? "CROSS_DEPT" : "TASK";
}

export type TypeBreakdown = { count: number; avgPct: number | null; weight: number };

export type MemberScore = {
  achievementPct: number;
  breakdown: Record<CardType, TypeBreakdown>;
};

const round1 = (n: number) => Math.round(n * 10) / 10;

export function computeMemberScore(
  items: { cardType: CardType; progressPct: number }[],
): MemberScore {
  const breakdown = {} as Record<CardType, TypeBreakdown>;
  let weightedSum = 0;
  let totalWeight = 0;

  for (const type of CARD_TYPES) {
    const pcts = items.filter((i) => i.cardType === type).map((i) => i.progressPct);
    const weight = CARD_TYPE_WEIGHTS[type];
    const avgPct = pcts.length ? round1(pcts.reduce((a, b) => a + b, 0) / pcts.length) : null;
    breakdown[type] = { count: pcts.length, avgPct, weight };

    // Jenis tanpa card dilewati, sehingga bobotnya otomatis dinormalisasi ulang.
    if (avgPct !== null && weight > 0) {
      weightedSum += avgPct * weight;
      totalWeight += weight;
    }
  }

  return {
    achievementPct: totalWeight > 0 ? round1(weightedSum / totalWeight) : 0,
    breakdown,
  };
}
```

### Langkah 2. Ganti perhitungan live di `getMemberProgress`

File: `backend/src/controllers/initiative.controller.ts`.

1. Tambahkan import di bagian atas file, dekat import `calculateProgressPercent`:
   ```ts
   import { CARD_TYPE_WEIGHTS, classifyTask, computeMemberScore } from "../utils/memberScore";
   ```
   Sesuaikan path relatifnya dengan import `progress` yang sudah ada di file itu.
2. Di blok `processedInitiatives`:
   - Hapus `iniWeightedSum`, `iniTotalWeight`, dan dua baris `+=` yang memakainya.
   - Hapus `const weightFactor = 2;`.
   - Di objek yang di-return, ganti `weightFactor,` dengan `cardType: "INITIATIVE" as const,` lalu `weightFactor: CARD_TYPE_WEIGHTS.INITIATIVE,`. Field `type: "INITIATIVE"` tetap ada.
3. Di blok `processedTasks`:
   - Hapus `taskWeightedSum`, `taskTotalWeight`, dan dua baris `+=` yang memakainya.
   - Hapus `const weightFactor = 1;`.
   - Di awal callback, tambahkan `const cardType = classifyTask(t);`.
   - Di objek yang di-return, ganti `weightFactor,` dengan `cardType,` lalu `weightFactor: CARD_TYPE_WEIGHTS[cardType],`. Field `type: "TASK"` dan `isCrossDept` tetap ada.
4. Ganti seluruh blok agregasi, dari `const totalWeightFactor = ...` sampai akhir `const taskAvg = ...`, dengan:
   ```ts
   const score = computeMemberScore(allItems);
   const { INITIATIVE: ini, TASK: task, CROSS_DEPT: cross } = score.breakdown;
   ```
5. Di objek `return { userId: user.id, ... }`, ubah dan tambahkan field berikut. Field lain jangan diubah.
   ```ts
   achievementPct: score.achievementPct,
   initiativeAchievementPct: ini.avgPct ?? 0,
   taskAchievementPct: task.avgPct ?? 0,          // sekarang TANPA lintas dept
   crossDeptAchievementPct: cross.avgPct ?? 0,    // baru
   typeBreakdown: score.breakdown,                // baru, dipakai UI
   totalAssignedTasks: allItems.length,
   totalInitiativesCount: ini.count,
   totalTasksCount: task.count,                   // sekarang TANPA lintas dept
   totalCrossDeptCount: cross.count,              // baru
   ```
6. Di response JSON utama (`res.status(200).json({ role, userCount, ... members })`) pada jalur live **dan** jalur snapshot, tambahkan `cardTypeWeights: CARD_TYPE_WEIGHTS,`.
7. Kalau TypeScript protes soal tipe `allItems` saat dikirim ke `computeMemberScore`, pastikan `cardType` di item inisiatif bertipe literal (`"INITIATIVE" as const`) dan `progressPct` bertipe number. Jangan memakai `any` secara luas.

### Langkah 3. Simpan rincian per jenis di snapshot sprint

File: `backend/src/services/sprint.service.ts`, fungsi `closeAndRolloverSprint`.

1. Import `classifyTask` dan `computeMemberScore` dari `../utils/memberScore`.
2. Ganti loop `userInitiatives.forEach(...)` dan `userTasks.forEach(...)` beserta variabel `iniWeightedSum`, `iniTotalWeight`, `taskWeightedSum`, dan `taskTotalWeight` dengan dua `map` yang menghasilkan item. Rumus persen per item disalin **persis** dari kode lama, termasuk aturan DONE/CLOSED = 100 dan clamp 0-100:
   ```ts
   const iniItems = userInitiatives.map((init) => {
     const val = init.achievedValue ?? init.currentValue ?? 0;
     let pct = calculateProgressPercent(val, init.targetValue, init.targetType);
     if (init.kanbanStatus === "DONE" && pct < 100) pct = 100;
     pct = Math.min(100, Math.max(0, Math.round(pct * 10) / 10));
     return { id: init.id, title: init.title, status: init.kanbanStatus,
              type: "INITIATIVE", cardType: "INITIATIVE" as const, progressPct: pct };
   });

   const taskItems = userTasks.map((t) => {
     // salin logika pct task lama di sini, tanpa diubah
     ...
     return { id: t.id, title: t.title, target: t.targetValue, current: t.currentValue,
              baseline: t.baselineValue, status: t.kanbanStatus || t.status,
              type: "TASK", cardType: classifyTask(t), isCrossDept: t.isCrossDept || false,
              progressPct: pct };
   });

   const score = computeMemberScore([...iniItems, ...taskItems]);
   const totalScore = score.achievementPct;
   ```
3. Ganti `const detailsJson = { ... }` dengan bentuk versi 2. Bentuknya tetap objek, jadi **tidak perlu perubahan skema Prisma**:
   ```ts
   const detailsJson = {
     version: 2,
     initiativeCount: userInitiatives.length,
     initiatives: iniItems,
     tasks: taskItems,
     breakdown: score.breakdown,
   };
   ```
4. Jangan ubah filter query (`where`), `completedTasks`, atau logika rollover. Bagian itu di luar cakupan.

### Langkah 4. Baca snapshot versi 2 di controller

File: `backend/src/controllers/initiative.controller.ts`, blok `.map((s) => ({ ... }))` di jalur sprint CLOSED.

Ganti isi map dengan logika berikut, dengan tetap menyertakan field identitas user yang sudah ada (`userId`, `userName`, `role`, `position`, `department`, `teamName`, `isActive`):

```ts
const d = (s.detailsJson as any) || {};
const items = (d.initiatives || []).concat(d.tasks || []);
const isV2 = d.version === 2 && d.breakdown;

// ...field identitas user tetap seperti sekarang...
achievementPct: s.totalScore,
initiativeAchievementPct: isV2 ? d.breakdown.INITIATIVE.avgPct ?? 0 : s.totalScore,
taskAchievementPct:       isV2 ? d.breakdown.TASK.avgPct ?? 0       : s.totalScore,
crossDeptAchievementPct:  isV2 ? d.breakdown.CROSS_DEPT.avgPct ?? 0 : 0,
typeBreakdown: isV2 ? d.breakdown : null,
totalAssignedTasks: s.taskCount,
totalInitiativesCount: d.initiativeCount || 0,
totalTasksCount:     isV2 ? d.breakdown.TASK.count       : s.taskCount,
totalCrossDeptCount: isV2 ? d.breakdown.CROSS_DEPT.count : 0,
initiatives: items,
isSnapshot: true,
legacySnapshot: !isV2,
```

Sprint yang sudah ditutup sebelum fitur ini **tidak dihitung ulang**. `totalScore`-nya tetap memakai rumus lama 2:1. Ini disengaja supaya nilai historis tidak berubah diam-diam.

### Langkah 5. Perbarui UI Capaian Task Member

File: `frontend/app/pages/member-achievement.vue`.

1. **Deskripsi halaman** (`<p class="section-desc">`). Ganti teksnya dengan:
   > Pantau capaian target 100% setiap member. Capaian dihitung dari rata-rata progress tiap jenis card (Inisiatif, Task, dan Task Lintas Departemen) yang digabung dengan bobot sama. Jenis yang belum punya card tidak ikut dihitung.
2. **Footer jumlah card** (`<div class="task-count-label">`). Ubah menjadi:
   ```
   <strong>{{ m.totalAssignedTasks }}</strong> Card ({{ m.totalInitiativesCount || 0 }} Inisiatif, {{ m.totalTasksCount || 0 }} Task, {{ m.totalCrossDeptCount || 0 }} Lintas Dept)
   ```
3. **Rincian persen** (`<div class="breakdown-summary mb-3"`). Ganti dua `<span>` lama dengan tiga baris dari `m.typeBreakdown`:
   - Urutan dan label: `INITIATIVE` → "Inisiatif", `TASK` → "Task Pribadi/Assign", `CROSS_DEPT` → "Lintas Departemen".
   - Tiap baris menampilkan label, jumlah card (`count`), rata-rata (`avgPct` + "%", atau "–" jika `avgPct` bernilai `null`), dan bobot (`weight`, misalnya "bobot 1").
   - Baris dengan `count` 0 diberi warna redup (`#8897AE`) supaya jelas jenis itu tidak dihitung.
   - Jika `m.legacySnapshot` bernilai true atau `m.typeBreakdown` kosong, jangan tampilkan tiga baris itu. Tampilkan satu kalimat: "Rincian per jenis card tidak tersedia untuk sprint yang ditutup sebelum fitur ini."
   - Pindahkan inline style yang ada ke class di `<style scoped>`.
4. **Badge jenis item** (`<span class="task-type-pill"`). Tentukan jenis dengan `ini.cardType || (ini.type === 'TASK' ? 'TASK' : 'INITIATIVE')`, lalu:
   - `INITIATIVE` → teks "INISIATIF", gaya abu-abu seperti sekarang.
   - `TASK` → teks "TASK", gaya biru muda seperti sekarang.
   - `CROSS_DEPT` → teks "LINTAS DEPT", gaya baru: latar `#FEF3C7`, teks `#92400E`, border `#FDE68A`.
   - Buat helper kecil di `<script setup>`, misalnya `getCardType(item)` dan `cardTypeLabel`, lalu pindahkan inline style ke class `.pill-initiative`, `.pill-task`, dan `.pill-cross`.
5. Ikuti token DesignSystem.md: aksen `#0E97D6`, border `#F0F3F9` atau `var(--card-border)`, radius 6-8px, teks redup `#8897AE`. Pakai variabel CSS yang sudah ada (`var(--bg-page)`, `var(--card-border)`) supaya mode gelap tetap jalan.

## Di luar cakupan (jangan dikerjakan)

- Kode mati `memberProgressList`, `getMemberAchievement`, dan sejenisnya di `frontend/app/pages/initiatives.vue` (sekitar baris 3043-3113).
- `sprint-report.vue` dan `getSprintReportData` di `sprint.service.ts`, karena keduanya memakai perhitungan terpisah.
- Endpoint `GET /sprints/:id/member-scores`.
- Pemisahan task pribadi dan task assign atasan. Belum ada field yang membedakan keduanya, jadi keduanya tetap satu jenis **Task**.
- Perubahan `schema.prisma` atau migrasi DB.

## File yang diubah

- `backend/src/utils/memberScore.ts` (baru)
- `backend/src/controllers/initiative.controller.ts`
- `backend/src/services/sprint.service.ts`
- `frontend/app/pages/member-achievement.vue`

**Sebelum mulai:** `initiative.controller.ts` dan `sprint.service.ts` sudah punya perubahan uncommitted (KPI dan department) yang tidak terkait fitur ini. Minta user meng-commit atau men-stash perubahan itu dulu supaya diff fitur ini bersih. Jangan commit atas inisiatif sendiri.

## Verifikasi

1. **Type check backend.** Dari folder `backend/`, jalankan `npx tsc --noEmit`. Error baru di keempat file di atas harus nol. Error lama di file lain cukup dicatat, tidak perlu diperbaiki.
2. **Uji util.** Project belum punya test runner di backend, jadi buat skrip sementara di luar repo (scratchpad), jalankan dengan `npx ts-node`, lalu hapus. Skrip itu meng-import `computeMemberScore` dan memeriksa empat kasus di tabel **Contoh perhitungan**. Hasilnya harus 70, 75, 60, dan 0, dan untuk kasus D `breakdown.*.avgPct` harus `null`.
3. **Diagnostik frontend.** Pastikan `member-achievement.vue` tidak punya error baru di panel Problems VSCode.
4. **Uji manual di browser.** Jalankan backend (`npm run dev` di `backend/`) dan frontend, lalu buka `/member-achievement`:
   - Untuk sprint aktif, pilih satu member yang punya ketiga jenis card. Hitung manual rata-rata per jenis dari daftar item, lalu cocokkan dengan angka total dan rincian.
   - Pastikan task lintas dept yang punya parent inisiatif berbadge "LINTAS DEPT" dan terhitung di baris Lintas Departemen.
   - Pastikan member tanpa task lintas dept menampilkan "–" di baris itu, dan nilai totalnya tidak turun karena jenis itu.
   - Buka sprint yang sudah CLOSED. Halaman harus tetap tampil dan catatan "Rincian per jenis card tidak tersedia ..." muncul.
5. **(Opsional, hanya di DB dev, dengan izin user.)** Tutup satu sprint uji, lalu pastikan baris `member_sprint_progress` menyimpan `detailsJson.version = 2` beserta `breakdown`, dan rinciannya tampil di halaman.
