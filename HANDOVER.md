# Handover Log — Skolla BSC & OKR Suite

Dokumen ini mencatat log perubahan (changelog) per sesi kerja untuk keperluan handover antar developer. Diurut dari yang terbaru di atas.

---

## 20 November 2026

**Branch:** `penilaian-okr-overview` → merged ke `main`
**Commit terkait:** `c65e0ca`, `342cf56`

### Perubahan
1. **feat(retro): multi-mention filter + AI summary CTA for Action Item**
   - Filter "Disebut" di board Retro diubah dari single-select jadi multi-select (checkbox).
   - Endpoint baru `POST /api/retros/:id/ai-summary` — ringkasan Claude (`claude-haiku-4-5`) dari kartu Continue/Start/Stop, dipakai buat bantu isi Action Item. Butuh env `ANTHROPIC_API_KEY` di server, 503 kalau kosong.
   - File: `backend/src/controllers/retro.controller.ts`, `backend/src/routes/retro.routes.ts`, `frontend/app/pages/retro.vue`.

2. **feat(team): buka akses KR Saya untuk role TEAM dengan PIC terkunci ke diri sendiri**
   - Role TEAM sekarang bisa akses halaman `/leader/my-krs`.
   - Checkbox multi-PIC disembunyikan untuk role TEAM, PIC auto-terkunci ke diri sendiri saat buat Inisiatif.
   - Proteksi backend: `initiative.controller.ts` paksa `targetOwnerIds` ke `userId` sendiri untuk role TEAM (defense in depth, antisipasi manipulasi body request).
   - File: `frontend/app/components/AppSidebar.vue`, `frontend/app/pages/leader/my-krs.vue`, `backend/src/controllers/initiative.controller.ts`.

### Insiden & Perbaikan
- **Secret leak di git history:** Anthropic API key asli sempat ter-commit di `backend/.env.example` (commit `3cb8d206`). Terdeteksi oleh GitHub Push Protection saat `git push origin main` — push diblokir sebelum sempat tersebar ke remote.
  - **Perbaikan:** key diganti placeholder via `git rebase -i` + `commit --amend` pada commit terkait, branch `penilaian-okr-overview` diselaraskan ulang, `git gc --prune=now` untuk buang objek lama. Push ulang berhasil.
  - **Tindak lanjut wajib:** key asli yang sempat ter-commit di lokal harus di-revoke/rotate di Anthropic Console, meski tidak sempat ke-push ke GitHub. Kalau key yang sama dipakai di `backend/.env` production, ganti juga di server.
- `main` sebelumnya 1 commit di belakang `penilaian-okr-overview` (fitur TEAM access belum ter-merge). Sudah di-fast-forward merge.

### Perubahan Database
Tidak ada perubahan skema baru di sesi ini. Perubahan tabel `retro_*` (termasuk `retro_card_mention` untuk fitur mention) sudah masuk di rilis sebelumnya (17 Nov 2026) via `deploy_retro_tables.sql` dan `deploy_retro_mentions.sql`.

### Dokumen Terkait
- `RELEASE_NOTES_2026-11-20.md`

---

## 17 November 2026

**Commit terkait:** `3cb8d20` (sebelum rebase)

### Perubahan
- Fitur baru: Sprint Retrospective Board (`/retro`) — kartu Stop/Start/Continue, mood tim, reaksi emoji, buka/tutup board oleh MANAGER/LEADER, audit log.
- Dialog konfirmasi native browser diganti modal custom (`useConfirm` + `ConfirmModal.vue`) di halaman Retro.
- Menu Roadmap Produk disembunyikan sementara dari sidebar (di-comment, bukan dihapus).

### Perubahan Database
4 tabel baru via `deploy_retro_tables.sql` (idempotent): `retro_board`, `retro_card`, `retro_mood`, `retro_reaction`. Tidak ada kolom tabel lama yang diubah.

### Dokumen Terkait
- `RELEASE_NOTES_2026-11-17.md`
- `docs/PRD_Sprint_Retrospective.md`

---

## 10 November 2026

**Commit terkait:** `a41e4b9`

### Perubahan
- Fitur Product Roadmap interaktif 3-level (Domain → Epic → Feature): Gantt chart (`ProductRoadmapGantt.vue`), modal CRUD (`RoadmapModals.vue`), controller & routes baru (`roadmap.controller.ts`, `roadmap.routes.ts`).

### Perubahan Database
Tabel baru via `deploy_roadmap_tables.sql`: `roadmap_domain`, `roadmap_epic`, `roadmap_feature`.

### Dokumen Terkait
- `PROJECT_ARCHITECTURE_SPEC.md`
