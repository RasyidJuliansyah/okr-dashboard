# Release Notes — Skolla BSC & OKR Suite
**Versi:** Release 1.8
**Tanggal:** 20 November 2026
**Fokus:** Filter mention multi-select + Ringkasan AI di Retro, akses "KR Saya" untuk role TEAM

---

## 1. Retro: Filter "Disebut" Jadi Multi-Select

Sebelumnya filter kartu berdasarkan siapa yang disebut (mention) di board Retro hanya bisa pilih satu pegawai sekaligus. Sekarang filter diubah jadi checkbox multi-pilih, jadi bisa cek kartu yang menyebut beberapa pegawai sekaligus dalam satu tampilan.

**Detail teknis:** `frontend/app/pages/retro.vue` — state `mentionFilterIds` (array, bukan string tunggal lagi), dropdown `mention-filter-bar` pakai `<input type="checkbox">`.

---

## 2. Retro: Ringkasan AI untuk Action Item

Kolom Action Item di board Retro sekarang punya tombol **"Ringkasan AI"** yang merangkum isi kartu Continue/Start/Stop jadi maksimal 3 poin rekomendasi tindak lanjut yang konkret, pakai Anthropic Claude (model `claude-haiku-4-5`). Tersedia tombol Reset buat hapus ringkasan dan generate ulang. Ringkasan tidak disimpan ke database — murni on-demand setiap klik.

**Detail teknis:**
- Endpoint baru: `POST /api/retros/:id/ai-summary` (`backend/src/controllers/retro.controller.ts`, `backend/src/routes/retro.routes.ts`)
- Perlu env var `ANTHROPIC_API_KEY` di server; kalau kosong, endpoint balas `503 Ringkasan AI sedang tidak tersedia` (fitur degradasi dengan baik, tidak bikin board error).
- UI: `frontend/app/pages/retro.vue` (`.ai-summary-box`, fungsi `generateAiSummary`).

> Saya belum sepenuhnya yakin soal batas rate-limit/biaya pemakaian Anthropic API untuk fitur ini — sebaiknya dicek ke dashboard Anthropic kalau pemakaian mulai ramai.

---

## 3. Akses "KR Saya" Dibuka untuk Role TEAM

Sebelumnya halaman **KR Saya** (`/leader/my-krs`) hanya bisa diakses role LEADER/MANAGER ke atas. Sekarang role **TEAM** juga bisa mengakses halaman ini untuk melihat Key Result yang di-assign ke mereka dan membuat Inisiatif dari situ.

**Penyesuaian untuk role TEAM:**
- Menu **KR Saya** kini tampil di sidebar untuk role TEAM.
- Saat role TEAM membuat Inisiatif dari KR Saya, checkbox pemilihan multi-PIC disembunyikan — PIC otomatis terkunci ke diri sendiri (tidak bisa menugaskan ke orang lain).
- Proteksi juga ditambahkan di backend (bukan cuma UI): kalau role TEAM mencoba mengirim `targetOwnerIds` lain lewat manipulasi request, backend tetap memaksa PIC jadi diri sendiri.

**Detail teknis:** `frontend/app/components/AppSidebar.vue`, `frontend/app/pages/leader/my-krs.vue`, `backend/src/controllers/initiative.controller.ts`.

---

## Catatan
Rilis ini tidak mengubah skema database (perubahan tabel `retro_*` sudah masuk di rilis sebelumnya, `RELEASE_NOTES_2026-11-17.md`).
