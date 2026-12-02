---
slug: faris-pbse-trace
status: plan-written
intent: clear
review_required: false
plan_path: .omo/plans/faris-pbse-trace.md
approach: Lima paket Faris melalui perubahan minimal dan verifikasi berlapis.
pending-action: handoff plan.
---

# Draft: faris-pbse-trace

## Affected user and ideal state

Mahasiswa, peninjau, pembaca publik, dan dua pengembang TRACE. Ledger IS-1–IS-5 dan GAP-1–GAP-5 berada pada §Scope di plan. Setiap baris dipetakan ke tugas dan bukti.

## Components (topology ledger)

- F1 Edit dan arsip. Tugas 2–3, bukti E/02–03.
- F2 Template, draf, dan filter. Tugas 4–5, bukti E/04–05.
- F3 Izin bukti dan preview biner. Tugas 6–7, bukti E/06–07.
- F4 Paritas portofolio dan cetak. Tugas 8–9, bukti E/08–09.
- F5 Tag, refleksi, avatar, dan aksesibilitas. Tugas 10–12, bukti E/10–12.

## Findings (cited - path:lines)

- Checkout aktif di 6dedfc7. HEAD remote 746fea03 telah diinspeksi pada salinan sementara dan punya AGENTS.md, SDK 4/5, helper upsert, join, dan project feed.
- ContributionDetailPage.tsx:234 mengirim semua bukti; attestationService.ts:137 menerima subset; izin yang telah ada tetap berlaku.
- PortfolioPage.tsx:51 memakai includeEvidence sebagai pengaturan grant. PublicPortfolioPage.tsx:42 membaca data efektif tanpa sesi.
- contributionService.ts:98 dan :162 memakai literal schema:keywords untuk kategori. ACL berlaku per resource di AGENTS.md §3.

## Decisions (with rationale)

- Fokus F1–F5. D1–D5 hanya menjadi titik integrasi dan handoff.
- Tapak perubahan kecil di service yang ada. F5 memakai DefinedTerm untuk tag dan resource owner-only untuk refleksi.
- Browser print dan preview terbit dibangun dari data yang sama dengan viewer anonim.
- Vitest untuk kontrak dan browser untuk izin efektif, UX, dan PDF. Uji baseline saat eksekusi.
- Biaya, kapasitas, serta penyedia tambahan tidak mengubah scope. Stack dan target pengguna mengikuti penugasan. Data uji sintetis.

## Scope IN

Rencana kerja dan pemeriksaan awal baca-saja. Pengerjaan masa depan terbatas pada paket dalam §4 penugasan.

## Scope OUT (Must NOT have)

Perubahan produk pada turn perencanaan, implementasi D1–D5, migrasi massal, atau perubahan arsitektur.

## Open questions

Akun uji provider publik dan status integrasi Dhimas dicatat sebagai dependensi verifikasi eksekusi. Rencana dapat dipakai dengan CSS lokal dan fixture.

## Approval gate

status: plan-written
Permintaan pengguna menetapkan deliverable sebagai rencana. Implementasi berada pada sesi eksekusi terpisah.
