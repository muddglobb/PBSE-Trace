# Rencana Kerja Maulana Faris — PBSE-Trace

## TL;DR (For humans)

Faris menyelesaikan lima paket. Mahasiswa dapat mengedit catatan, mencatat kontribusi dengan cepat, memilih bukti untuk peninjau, mencetak portofolio, serta menyimpan tag dan refleksi pribadi. Preview setelah terbit memakai data yang bisa dibaca pembaca anonim. Refleksi pribadi berada pada resource Solid terpisah agar tetap privat ketika kontribusinya dibagikan.

**Besaran** XL, tiga gelombang. Prioritas berurutan F1–F2, F3–F4, lalu F5. Risiko terbesar berasal dari izin yang sudah aktif, perbedaan antara proyeksi publikasi dan hasil di Pod, serta perubahan pada penyimpanan kontribusi.

**Keputusan rancangan** Gunakan service Solid yang ada, cetak dengan fasilitas browser, simpan tag Schema.org tanpa mengubah literal kategori lama, dan jaga perubahan lintas paket Dhimas lewat kontrak serta uji integrasi.

## Scope

### Affected user and ideal state

Mahasiswa mencatat pekerjaan, pemilik meminta konfirmasi, rekan membaca bukti yang diizinkan, dan penerima membuka portofolio tanpa login. Faris menutup celah UX pada alur tersebut dan bekerja paralel dengan Dhimas.

| Baris | Hasil atau celah | Alasan |
| --- | --- | --- |
| IS-1 · F1 | Pemilik dapat edit, arsipkan/pulihkan, dan memahami dampak hapus. Alur proyek tim tetap berjalan. | Relasi, akses, dan identitas resource bertahan. |
| GAP-1 | Service update sudah tersedia, tetapi UI edit dan arsip kontribusi belum tersambung. | Perlu perubahan kecil pada entry point normal. |
| IS-2 · F2 | Pencatatan cepat, draf pulih, dan hasil filter sesuai data. | Pengguna bisa melanjutkan pekerjaan setelah gangguan. |
| GAP-2 | Form membuka isian baru dan filter belum mencakup proyek, bukti, serta respons review aktual. | Draf hilang dan referensi review bisa salah dibaca sebagai konfirmasi. |
| IS-3 · F3 | Pemilik menentukan grant bukti pada undangan dan membuka preview file lewat sesi Solid. | Bukti privat yang belum dipilih tetap tertutup. |
| GAP-3 | Detail mengirim semua bukti ke helper dan kartu membuka biner di tab baru. | Pemilik perlu kontrol terpilih dan preview inline. |
| IS-4 · F4 | Builder, viewer anonim, dan PDF konsisten pada konten terbit, dengan status gagal yang jelas. | Pemilik tahu apa yang benar-benar diterima pembaca. |
| GAP-4 | Builder memakai perkiraan. Viewer membaca hasil nyata tetapi sebagian error resource terkait ditelan service. | Tampilan dan status bisa berbeda. |
| IS-5 · F5 | Tag kompatibel dengan data lama, refleksi hanya terbaca pemilik, avatar punya fallback, dan alur nyaman di mobile serta lewat keyboard. | Privasi dan perilaku data bertahan lintas sesi serta klien. |
| GAP-5 | Kategori memakai `schema:keywords`, ACL berlaku per dokumen, dan auth hanya mengekspos nama profil. | Tag perlu representasi tanpa ambiguitas. Refleksi membutuhkan batas resource sendiri. |

### Baseline dan sumber

- Baca [penugasan terbaru](../../PENUGASAN-PBSE-TRACE.md) §§2, 4–7, [blueprint TRACE](../../TRACE.md), dan [design system](../../design%20%281%29.md). Baca `AGENTS.md` dari checkout kerja terkini sebelum perubahan.
- Checkout lokal `faris`, `main`, dan pelacak `origin/main` menunjukkan `6dedfc7`. HEAD GitHub pada 1 Desember 2026 adalah [`746fea03`](https://github.com/muddglobb/PBSE-Trace/tree/746fea03b6221f509a45c82159ae054f27d84f6e). Salinan sementara mengonfirmasi `AGENTS.md`, Solid SDK 4/5, `saveOrUpdateDatasetAt`, join proyek, feed tim, dan delapan deklarasi uji. Klaim lulus 8/8 dan dua Pod berasal dari penugasan. Verifikasi ulang pada tugas 1. Referensi baris pada plan menunjuk snapshot ini.

### Must have

- F1–F5, validasi Zod, IRI domain kanonis `https://schema.org/`, kompatibilitas data lama, dan satu `.ttl` per entitas. Pakai service dan hook existing serta komponen baru yang fokus. Mutasi Solid dilakukan dengan sesi serta Pod pemilik.
- Pertahankan `sameAs`, keanggotaan, feed, route/callback, relasi bukti/review, dan perilaku ACL existing. Update memakai `saveOrUpdateDatasetAt` melalui service yang sudah memakainya. Pada konflik versi yang terdeteksi, muat ulang dan biarkan pengguna meninjau ulang isian.
- Pada `ProjectDetailPage.tsx`, tambahkan import dan satu mount komponen edit. Pada `AppShell.tsx`, tambahkan slot avatar. Pada registrasi bersama, tambah type/IRI/schema/serializer secara additive. Koordinasikan bagian mapper kontribusi, schema gabungan, dan suite mapping saat F5 terintegrasi. Laporkan kebutuhan edit di luar ownership sebelum menyentuh file terkait.
- Untuk eksekusi, gunakan skill programming pada TypeScript, frontend pada form/layout/print, dan visual-qa pada render web/PDF. Ikuti token serta bahasa UI yang tersedia di TRACE.

### Must NOT have (guardrails, anti-slop, scope boundaries)

- Paket D1–D5 milik Dhimas. Faris memakai `attestationService.ts`, `portfolioService.ts`, `evidenceService.ts`, dan `projectFeedService.ts` melalui kontrak yang ada. Masalah yang membutuhkan perubahan pada service atau halaman Dhimas dicatat sebagai handoff beserta reproduksinya.
- Batas arsitektur mencakup browser, SDK yang sudah digunakan, dan Solid Pod. Backend baru, perubahan route, dependensi PDF baru, migrasi massal, serta grant publik pada kontainer berada di luar scope.
- Data refleksi, token, kredensial, file nyata, dan data Pod privat berada di luar preview publik, PDF, fixture, dan log uji. Pakai data sintetis di Pod uji.

## Verification strategy

- **Strategi** Vitest untuk perilaku data, status, dan ACL yang bisa dibuktikan lewat fixture. Reproduksi regresi yang teridentifikasi sebelum perbaikan. Gunakan tes browser setelah perubahan untuk form, alur Solid, fokus, dan cetak. Uji RDF baru di suite resmi dengan `assertPureSchemaOrgDataset()`.
- **Terminal** Pada checkout kerja: `git rev-parse HEAD`, `node --version`, `npm --version`, `npm ci`, `npm test`, dan `npm run build`. Catat stdout dan exit code aktual. Jalankan test/build saat baseline, setiap selesai paket, dan setelah integrasi. Gunakan `npm.cmd` bila shim PowerShell terhalang.
- **Lingkungan** Jalankan CSS lokal dari §7 penugasan, lalu `npm run dev`. Browser A adalah pemilik, B adalah peninjau di profil lain, C adalah konteks anonim baru. Uji hak baca anonim dengan `curl.exe -sS -o NUL -w "%{http_code}" "<URI-uji>"`. Untuk B gunakan sesi Solid B dan catat status aktual tanpa mencetak header autentikasi. Ulangi uji integrasi pada penyedia demo bila dua akun uji tersedia.
- **Visual** Uji 375×812, 1280×800, dan zoom 200%. Jalankan Tab, Shift+Tab, Escape, serta pemeriksaan kontras. Simpan PDF dari browser, render setiap halaman dengan Poppler/PyMuPDF, lalu cek isi dan pagination.
- **Bukti** `E=.omo/evidence/faris-pbse-trace` atau direktori attempt pelaksana. Setiap tugas menyimpan `E/NN/result.md` berisi revisi, skenario, expected/actual, perintah, dan hasil. Screenshot, log, serta PDF memakai data sintetis dan berada di luar commit.

## Execution strategy

### Parallel execution waves

1. **Baseline dan pencatatan** Tugas 1–5. Smoke test buat proyek, B gabung, buat kontribusi, edit, lalu cek feed. Uji D1 bila sudah terintegrasi.
2. **Bukti dan portofolio** Tugas 6–9. Jalankan grant di fixture segar dan baca hasil publik dengan C. Sesudah D3/D4 tersedia, cek default review privat, review salah target ditolak, serta revoke portofolio. Kerjakan UI Faris terhadap kontrak saat ini.
3. **Tag, refleksi, dan polish** Tugas 10–12. Jalankan regresi bersama dan demo dua Pod. Sertakan SHA-256 dan inspector di uji lintas tim setelah D5 tersedia.

### Dependency matrix

| Tugas | Prasyarat | Membuka | Bisa paralel dengan |
| --- | --- | --- | --- |
| 1 | — | 2–12 | — |
| 2 | 1 | 12 | 3, 4 |
| 3 | 1 | 6, 10, 11 | 2, 4 |
| 4 | 1 | 5, 10, 11 | 2, 3 |
| 5 | 4 | 12 | 2, 3 setelah 4 |
| 6 | 3 | 7 | 8 |
| 7 | 6 | 12 | 8 |
| 8 | 1 | 9 | 6, 7 |
| 9 | 8 | 12 | 7 |
| 10 | 3, 4 | 11 | persiapan visual 12 |
| 11 | 3, 4, 10 | 12 | persiapan visual 12 |
| 12 | 2–11 | verifikasi akhir | — |

Serialkan perubahan yang menyentuh halaman yang sama. Ini terutama berlaku untuk `ContributionDetailPage.tsx` pada F1/F3/F5 dan `ContributionsPage.tsx` pada F2/F5.

### Kontrak kasus tepi

| Paket | Keputusan untuk pelaksana |
| --- | --- |
| F1 | Model saat ini memisahkan peran proyek dan output kontribusi. Pertahankan bentuk itu. Rekaman `Archived` tetap bisa ditemukan dan dipulihkan, dengan perubahan ke daftar, feed, atau portofolio lama hanya jika dibutuhkan untuk menampilkan status. Jalur edit baru menerapkan field yang diubah saja terhadap versi resource terkini. Pakai precondition/ETag bila didukung. Uji edit bersamaan dengan penautan review/bukti dan laporkan konflik bila kedua perubahan menyentuh field yang sama. Hilangkan toleransi 60 detik pada indikator edit material baru. Aksi arsip/pulihkan pada jalur baru mempertahankan timestamp material. Untuk data lama, label perubahan tanggal tetap faktual. |
| F2 | Sediakan tombol **Coba Lagi**. Alokasikan ID melalui `generateId()` sebelum penulisan pertama dan simpan ID percobaan di envelope draf. Gunakan parameter opsional pada `createContribution` dan `useContributions().add`, dengan nilai default existing untuk pemanggil lain. Sepakati titik integrasi ini dengan Dhimas karena D1 dapat menggunakan API yang sama. Jika respons hilang, cek URI percobaan secara spesifik lewat sesi pemilik. URI dengan data yang cocok berarti operasi sudah berhasil. Hanya 404 terkonfirmasi yang boleh memicu percobaan ulang ke URI yang sama. Untuk 401/403, jaringan gagal, atau isi berbeda, pertahankan draf dan tampilkan status yang bisa ditindaklanjuti. Lanjutkan sinkronisasi feed secara terpisah tanpa membuat ulang kontribusi. Uji respons hilang setelah tulis, 404 sebelum tulis, konflik isi, feed gagal, dan refresh. |
| F3 | `getResourceAccessSummary()` mengembalikan nilai default saat baca ACL gagal. Perlakukan hasil itu sebagai belum terverifikasi ketika pembacaan izin gagal. Jika perlu, adapter baca milik Faris membedakan izin eksplisit, penolakan, dan status tak diketahui tanpa mengubah setter atau revoke Dhimas. |
| F4 | Review privat yang memang tak terlihat pada sesi anonim dikecualikan dari isi publik. Untuk biner bukti, metadata publik saja belum cukup. Tampilkan link aksi hanya setelah akses efektif biner bisa dipastikan dengan baca anonim yang didukung provider. Pada kegagalan parsial, tampilkan pesan umum tanpa membocorkan judul/URL resource privat. Preview sebelum terbit boleh menggambarkan grant yang direncanakan. PDF rancangan yang bisa dibagikan membatasi URL bukti pada yang sudah terbaca publik. |
| F5 | Buat `reflections/` secara lazy memakai mekanisme `ensureContainer()` yang ada, di service Faris. Verifikasi izin efektif untuk pemilik dan batas terhadap akses publik/grup/agen sebelum menulis isi. Bila provider tidak memberi cara untuk menetapkan dan memeriksa kebijakan pemilik yang didukung, tampilkan kegagalan refleksi dengan isian tetap tersedia di memori. Audit juga modal alur utama di halaman Dhimas. Temuan pada file milik Dhimas menjadi handoff dengan bukti, sementara perbaikannya tetap masuk scope pemilik. |

## Todos

- [ ] 1. Tetapkan baseline dan daftar perilaku yang harus bertahan
  - **Tindakan** Siapkan checkout kerja terisolasi dengan `main` terbaru melalui workflow tim. Baca `AGENTS.md`. Catat status dan SHA. Simpan file penugasan untracked di checkout asal. Buat fixture proyek privat, proyek undangan, kontribusi tim, review, PDF, dan gambar.
  - **Referensi** Penugasan §§1–2, 5–7, `src/App.tsx`, `src/lib/solid.ts:195`, `src/services/projectFeedService.ts`, dan suite mapping.
  - **Terima jika** Baseline memiliki helper upsert, join, dan feed, dengan hasil test/build tercatat. Jika gagal, pisahkan masalah setup dari kegagalan aplikasi sebelum melanjutkan perubahan.
  - **QA** `npm ci`, `npm test`, `npm run build`. Browser A/B buat/join dan cek feed. C gagal membaca fixture privat. Bukti `E/01/result.md`.
  - **Commit** Tahap verifikasi.
  - Recommended task executor category: git — basis dan kebersihan branch.

- [x] 2. F1 — Sambungkan edit proyek di daftar dan detail
  - **Tindakan** Buat `src/components/ui/EditProjectModal.tsx`. Sambungkan pada `ProjectsPage.tsx` dan satu mount di `ProjectDetailPage.tsx`. Prefill dari versi proyek saat dialog dibuka. Pakai `projectInputSchema` serta `useProjects().edit` atau `updateProject()`. Simpan judul, peran, tanggal, kategori, organisasi, dan deskripsi. Batasi edit kanonis ke pemilik. Proyek tertaut mempertahankan perilaku join dan sumber kanonis. Pertahankan ACL dan anggota, lalu mutakhirkan state dari hasil save. Cek versi terbaru sebelum update. Sajikan konflik yang terdeteksi tanpa membuang input.
  - **Referensi** `src/services/projectService.ts:346`, `src/hooks/useProjects.ts`, `src/lib/validation.ts`, dan desain §§9.9, 10.4–10.5.
  - **Terima jika** Edit dari kedua tempat bertahan setelah refresh. Tanggal invalid, kegagalan request, atau double-click tidak membuang isi atau membuat catatan baru. Arsip proyek tetap mempertahankan kontribusi.
  - **QA** Browser A edit dua kali dari daftar/detail, refresh, archive/restore proyek dan cek kontribusi. B buka proyek join, verifikasi kontrol kanonis. Uji error tanggal dan mode offline. Bukti `E/02/result.md` dan screenshot dialog.
  - **Commit manusia** `feat(projects): connect project edit dialogs`.
  - Recommended task executor category: visual-engineering — form dan dialog.

- [x] 3. F1 — Edit, arsip/pulihkan, dan konfirmasi hapus kontribusi
  - **Tindakan** Buat `EditContributionModal.tsx` dan pasang di `ContributionDetailPage.tsx`. Pakai `contributionInputSchema` dan `updateContribution()`. Edit bidang kontribusi yang sudah dimodelkan, termasuk output. Peran berasal dari proyek. Refresh versi sebelum simpan dan gunakan relasi bukti/review terkini. Jaga URI, identitas, proyek, serta visibilitas. Archive/restore mengubah status `Archived` ↔ `Recorded` saja sebagai tindakan produk. Hapus menjelaskan bahwa baseline menghapus resource kontribusi dengan kemungkinan tautan menggantung, sedangkan bukti dan dokumen review dari Pod lain dapat tetap ada.
  - **Review** Peringatkan sebelum penyimpanan perubahan materi yang telah ditinjau. Baseline memberi toleransi 60 detik. Uji perubahan segera sesudah review. Pakai label faktual “diperbarui setelah konfirmasi” saat timestamp lama tidak dapat membedakan jenis perubahan. Pertahankan perilaku link review yang tidak menaikkan `dateModified`.
  - **Referensi** `src/services/contributionService.ts:258` serta `linkAttestationToContribution`, `src/pages/ContributionDetailPage.tsx:317` dan `:586`.
  - **Terima jika** Aksi pemilik berjalan, update kedua selesai tanpa create-only 412, arsip bertahan setelah refresh, dan bukti/review serta feed tetap terhubung.
  - **QA** Browser A/B buat review lalu segera edit. Cek peringatan dan badge, uji batal hapus, arsip/pulihkan, konflik versi, dan gagal simpan. Bandingkan `hasPart`/`review` antarversi. Bukti `E/03/result.md`.
  - **Commit manusia** `feat(contributions): edit and archive existing records`.
  - Recommended task executor category: unspecified-high — state dan invariansi relasi.

- [x] 4. F2 — Template cepat, autosave draf, dan pemulihan simpan
  - **Tindakan** Buat `ContributionTemplates.tsx` dan utilitas `src/lib/contributionDraft.ts`. Lima template: Panitia Acara, Tugas Kelompok, Pengembangan Fitur, Riset/Lab, Magang. Isi kategori dan panduan deskripsi sambil mempertahankan input yang telah diisi pengguna. Simpan draf dengan envelope berversi di `trace:contributionDraft` per WebID dan Pod aktif. Hydrate setelah identitas diketahui. Prioritaskan proyek eksplisit yang valid dari `?new=1&project=…` saat konteks berbeda. Sediakan hapus draf. Bersihkan pada keberhasilan create, setelah URI diketahui. Jika hasil write tidak pasti, baca ulang terlebih dahulu. Tawarkan buka catatan yang ditemukan dan hindari retry otomatis. Pertahankan pemanggilan `add` dan sync feed tim.
  - **Referensi** `src/pages/ContributionsPage.tsx:40–150`, `src/hooks/useContributions.ts`, `src/services/projectFeedService.ts:167`, desain §§10.6, 11.1–11.3.
  - **Terima jika** Draf parsial pulih setelah refresh, tetap terisolasi pada akun atau Pod lain, dan bertahan saat gagal. Storage bermasalah ditangani. Refleksi F5, token, dan file bukti tidak masuk draf.
  - **QA** Jika menambahkan suite utilitas, jalankan `npm test -- --run src/__tests__/contributionDraft.test.ts`. Browser A ukur tiga percobaan dari form kosong dengan Pod siap hingga tersimpan, target median sekitar 60 detik. Uji refresh, akun B, JSON cacat, offline, serta hasil tulis ambigu. Bukti `E/04/result.md`.
  - **Commit manusia** `feat(contributions): add templates and resumable drafts`.
  - Recommended task executor category: unspecified-high — lifecycle dan retry.

- [x] 5. F2 — Filter kombinasi dengan status review aktual
  - **Tindakan** Hubungkan pencarian dan filter proyek, kategori, bukti, serta konfirmasi memakai AND. Gunakan `contributionBelongsToProject()` untuk proyek kanonis/tertaut. Bukti berarti ada referensi bukti. Konfirmasi positif memerlukan review terbaca dengan respons `confirmed` dan `itemReviewed` yang cocok setelah normalisasi resource URL dan `#it` dengan `toResourceUrl()`/`toThingUrl()`. Self-reported berarti belum ada review tertaut. Parsial, disputed, dan review tidak terbaca diberi status tersendiri. Dedup pembacaan review per URI. Batasi pemuatan ke daftar yang relevan dan cache per sesi.
  - **Referensi** `ContributionsPage.tsx`, `src/services/projectService.ts:75`, `src/services/attestationService.ts`, `StatusBadge.tsx`.
  - **Terima jika** Kombinasi bekerja dengan pencarian kosong atau terisi, proyek join tetap cocok, dan hasil kosong dibedakan dari gagal memuat.
  - **QA** `npm test -- --run src/__tests__/contributionFilters.test.ts`. Browser pilih kombinasi pada fixture lima kondisi review, termasuk review salah kontribusi dan satu resource inaccessible. Bukti `E/05/result.md`.
  - **Commit manusia** `feat(contributions): filter records by evidence and review`.
  - Recommended task executor category: unspecified-high — klasifikasi dan filter.

- [x] 6. F3 — Checklist bukti dan ringkasan izin undangan
  - **Tindakan** Pada `ContributionDetailPage.tsx`, mulai dengan pilihan kosong dan kirim hanya irisan evidence yang dicentang dan masih ada ke `grantCollaboratorAttestationAccess()`. Ringkas kontribusi, konteks proyek yang ikut dibaca, metadata, serta biner terpilih. Tampilkan cakupan grant baru, termasuk penjelasan singkat tentang bukti yang sebelumnya sudah terakses lewat proyek tim atau publikasi. Gunakan pembacaan akses aktual jika tersedia. Jika helper selesai dan status salah satu grant gagal diperiksa, tampilkan “cakupan belum terverifikasi”. Pertahankan pilihan rekan, salin link, grant tim, dan revoke existing.
  - **Referensi** `ContributionDetailPage.tsx:234`, `src/services/attestationService.ts:137`, dan `src/lib/solid.ts:341`.
  - **Terima jika** Untuk B tanpa akses sebelumnya, metadata dan biner pilihan pertama terbaca. Bukti kedua tetap tertutup. Pilihan kosong berarti tanpa grant bukti baru. ACL lama tetap berlaku, termasuk saat uji dengan B yang sudah menjadi rekan tim.
  - **QA** A pilih satu dari dua bukti, B periksa viewer serta metadata/biner. Ulangi saat B telah mendapat grant dan saat ACL salah satu resource tidak dapat diverifikasi. Bukti `E/06/result.md`.
  - **Commit manusia** `feat(attestation): choose evidence per invitation`.
  - Recommended task executor category: deep-low — batas grant lintas Pod.

- [x] 7. F3 — Preview inline PDF dan gambar
  - **Tindakan** Buat `EvidencePreviewModal.tsx`, tambah aksi di `EvidenceCard.tsx`, dan mount pada detail kontribusi. Pakai SDK dan `session.fetch` untuk membaca biner. Ambil `Blob.size`, periksa MIME dan validitas format sebelum rendering. Tampilkan gambar melalui `img` dan PDF pada viewer browser yang mendukungnya. Untuk format yang tak bisa dirender, beri pesan dan aksi unduh bila tersedia. Kelola object URL pada close, pergantian file, unmount, dan hasil request yang terlambat.
  - **Referensi** `src/components/ui/EvidenceCard.tsx:31`, `src/services/evidenceService.ts:323`, `src/lib/validation.ts`, desain §§9.6, 9.9.
  - **Terima jika** A bisa membaca PDF dan gambar di modal dengan ukuran, status, Escape, dan fokus kembali ke trigger. B ketika ditolak akses mendapat pesan yang tepat. Jalur unduh dan tautan eksternal tetap berjalan.
  - **QA** Browser A/B cek dua jenis file, akses dicabut, byte salah format, pergantian cepat, dan cleanup object URL. Bukti `E/07/result.md` dan screenshot.
  - **Commit manusia** `feat(evidence): preview authenticated PDF and images`.
  - Recommended task executor category: visual-engineering — modal dan file preview.

- [x] 8. F4 — Satukan live preview dan representasi publik
  - **Tindakan** Buat `PortfolioPresentation.tsx` dan adapter baca `src/services/portfolioPreviewService.ts`. Pakai satu renderer untuk draft, preview terbit, dan viewer publik. Ambil data terbit melalui `fetchPublicPortfolio(uri, anonymousFetch)` dengan `credentials: 'omit'`, dan pertahankan `unwrapResourceUri()`. Sebelum publish, beri label proyeksi dan tampilkan data yang dipilih untuk grant, bukti yang sudah publik, serta review yang terbaca anonim. Checkbox existing mengatur grant baru. Setelah publish, muat ulang sebagai anonim dan tampilkan hasil aktual serta selisih yang dapat dibuktikan. Pertahankan data yang berhasil dibaca pada kegagalan child, dengan indikasi parsial. Bedakan kosong, 401/403, 404/invalid, dan error jaringan. Jangan tampilkan data dari request lama ketika URI berganti.
  - **Referensi** `src/pages/PortfolioPage.tsx:51`, `src/pages/PublicPortfolioPage.tsx:42`, `fetchPublicPortfolio()` dan `createAndPublishPortfolio()` pada `src/services/portfolioService.ts`.
  - **Terima jika** Preview terbit dan viewer menghasilkan isi, urutan, tautan, serta label yang sama. Resource privat absen. Cek error child dari adapter atau referensi yang tidak berhasil di-resolve. Investigasi perubahan perilaku ACL bersama Dhimas.
  - **QA** `npm test -- --run src/__tests__/portfolioPreview.test.ts`. Browser A/C bandingkan publikasi, bukti yang sebelumnya publik dengan checkbox mati, review privat, akses ditolak, koneksi putus, dan item pendukung gagal. Bukti `E/08/result.md` serta screenshot pasangan.
  - **Commit manusia** `feat(portfolio): sync previews with anonymous rendering`.
  - Recommended task executor category: deep-high — paritas dan akses efektif.

- [x] 9. F4 — Cetak dan simpan PDF dari builder dan viewer
  - **Tindakan** Tambah tombol pada kedua halaman, pakai `window.print()` serta `@media print` yang dibatasi pada root portofolio di `src/index.css`. Tampilkan profil, ringkasan/proyek, kontribusi, URL bukti publik, status review, dan sumber URI yang sesuai. Beri label PDF rancangan sebelum terbit. Sembunyikan navigasi, form, kontrol, dan modal. Gunakan margin A4, URL yang bisa membungkus, dan pemenggalan kartu yang tidak menghilangkan teks.
  - **Referensi** `PortfolioPage.tsx`, `PublicPortfolioPage.tsx`, `src/index.css`, desain §§10.9, 13–14.
  - **Terima jika** Kedua halaman dapat mencetak konten portofolio, termasuk hasil beberapa halaman dengan URL panjang. Tombol memberi perilaku jelas saat loading/ditolak.
  - **QA** Simpan PDF A/C untuk satu dan beberapa halaman di browser. Render setiap halaman. Bandingkan isi publik dan cek page break, navigasi hilang, serta tiadanya data privat. Bukti `E/09/result.md`, PDF dan hasil render.
  - **Commit manusia** `feat(portfolio): add print-ready PDF layout`.
  - Recommended task executor category: visual-engineering — pagination.

- [x] 10. F5 — Tag keahlian Schema.org yang kompatibel dengan kategori lama
  - **Tindakan** Pertahankan kategori sebagai satu literal `schema:keywords`. Tambahkan nilai lain sebagai referensi node lokal `schema:DefinedTerm` bernama `schema:name`, sehingga pembaca lama yang mengambil literal tetap membaca kategori. Gunakan fragmen deterministik dari nilai ternormalisasi. Zod memproses tag trim, dedup case-insensitive, maksimum 10 tag dan 40 karakter per tag sebagai default. Tambahkan field opsional ke tipe/skema, daftarkan IRI di `vocab.ts`, dan tambahkan mapping read/create/update serta JSON-LD. Jaga tag saat archive, link evidence/review, dan toggle visibilitas. Data tanpa tags mempertahankan bentuk ekspor lama.
  - **Referensi** `src/services/contributionService.ts:98` dan `:162`, `src/types/index.ts`, `src/lib/{validation,jsonld,vocab}.ts`, `src/__tests__/schemaMapping.test.ts`. [keywords](https://schema.org/keywords) · [DefinedTerm](https://schema.org/DefinedTerm)
  - **Terima jika** Data lama tetap parse, data baru round-trip, kategori tidak ambigu ketika ada tag berlabel sama, dan JSON-LD memakai konteks kanonis. Uji mutasi existing yang melakukan save ulang.
  - **QA** `npm test -- --run src/__tests__/schemaMapping.test.ts` untuk fixture lama/baru, tag duplikat, input terlalu panjang, dan RDF pure Schema.org. Browser A buat tag, edit, attach bukti, archive/restore, dan refresh. Bukti `E/10/result.md`.
  - **Commit manusia** `feat(contributions): add compatible Schema.org skill tags`.
  - Recommended task executor category: deep-low — kompatibilitas RDF.

- [x] 11. F5 — Refleksi pada resource privat pemilik
  - **Tindakan** Buat `src/services/contributionReflectionService.ts`. Pakai resource deterministik `<pod>/trace/reflections/<id>.ttl` bertipe `schema:CreativeWork`, `about` menunjuk kontribusi, dan `disambiguatingDescription` memuat teks. Tetapkan atau verifikasi kebijakan pemilik pada resource/container sebelum menyimpan isi. Jika izin efektif tak bisa dibuktikan, hentikan penulisan refleksi dengan pesan spesifik. Simpan relasi dari arah refleksi ke kontribusi saja. Tambahkan mapper murni, validasi, dan serializer privat untuk kontrak/fixture. Hanya UI pemilik memuat refleksi. Jika kontribusi sudah dibuat dan refleksi gagal, pertahankan URI kontribusi serta retry refleksi saja. Archive mempertahankan refleksi. Hapus kontribusi menangani resource refleksi sendiri dan melaporkan pembersihan parsial.
  - **Referensi** `AGENTS.md` §§3–4, `src/lib/solid.ts`, `src/lib/jsonld.ts`, `src/services/contributionService.ts`, `ContributionsPage.tsx` dan `ContributionDetailPage.tsx`. [disambiguatingDescription](https://schema.org/disambiguatingDescription)
  - **Terima jika** Refleksi pulih ketika A refresh. Setelah grant ke B dan publish ke C, RDF kontribusi, viewer, PDF, ekspor arsip, dan draf tidak memuat isi/IRI refleksi. URI refleksi hanya dapat dibaca pemilik. Uji round-trip dan namespace.
  - **QA** `npm test -- --run src/__tests__/schemaMapping.test.ts`. Browser A/B/C cek akses langsung dan data berizin. Simulasikan akses Pod yang tidak dapat diperiksa, dan gagal save companion setelah create sukses. Verifikasi retry tetap satu kontribusi. Bukti `E/11/result.md`.
  - **Commit manusia** `feat(contributions): persist owner-only reflections`.
  - Recommended task executor category: deep-high — privasi per resource dan operasi parsial.

- [ ] 12. F5 — Avatar, polish responsif, dan audit aksesibilitas
  - **Tindakan** Buat `WebIdAvatar.tsx` dan hook kecil untuk profil bila diperlukan. Cari `foaf:img`, `vcard:hasPhoto`, lalu `schema:image`. Filter URL HTTP(S) sesuai lingkungan, gunakan kebijakan referrer yang membatasi kebocoran, pakai fallback inisial saat kosong/gagal, dan perbarui saat akun berubah. Pasang di Dashboard dan slot additive AppShell. Rapikan kartu/empty state Dashboard dan Landing dengan token yang ada. Audit fokus awal, Tab dua arah, Escape, fokus kembali, label, kontras, status ikon+teks, serta target sentuh 44px.
  - **Referensi** `src/lib/solid.ts:110`, `src/lib/vocab.ts`, `src/pages/DashboardPage.tsx`, `LandingPage.tsx`, `src/components/layout/AppShell.tsx`, desain §§12–14, 21. [image](https://schema.org/image)
  - **Terima jika** Avatar punya fallback yang tepat, seluruh modal Faris dapat dipakai melalui keyboard, 375px dan 1280px terbaca, navigasi/sesi Solid tetap bekerja, dan PDF tetap konsisten.
  - **QA** Browser dua viewport dan zoom 200%. Cek avatar 404, sesi berubah, flow keyboard, form error, empty state, serta cetak. Simpan bukti kontras, screenshot, dan hasil `E/12/result.md`.
  - **Commit manusia** `feat(ui): add WebID avatar and accessible TRACE flows`.
  - Recommended task executor category: visual-engineering — aksesibilitas dan visual QA.

## Final verification wave

Prefix berikut menandai pemeriksaan akhir. Paket Faris disebut F1–F5 pada judul tugas.

- [x] F1. Audit scope dan ownership
  - Jalankan `git status --short`, `git diff --check`, dan `git diff --name-status <base>...HEAD`. Cek diff yang belum di-commit, file eksklusif, serta registrasi additive. Simpan `E/final/scope.md`.
- [x] F2. Verifikasi test, build, dan kompatibilitas
  - Jalankan `npm test` dan `npm run build` pada revisi integrasi. Periksa hasil uji namespace, pembacaan lama/baru, link, peran, dan konteks JSON-LD. Simpan `E/final/build.md`.
- [ ] F3. Uji end-to-end dan cetak pada browser
  - A membuat/edit proyek dan B gabung. B mencatat melalui template/draf, memilih bukti untuk A, menerima review, mengedit, memublikasi, dan mencetak. C membuka hasil publik. Uji bootstrap dua Pod, revoke, tugas, inbox, dan inspector sesuai §7 penugasan. Jalankan CSS lokal dan penyedia demo pada verifikasi rilis, dan tandai yang belum teruji bila lingkungan atau paket pasangan belum tersedia. Faris dan Dhimas meninjau README untuk memastikan setup serta perilaku fitur akhir sesuai hasil integrasi. Simpan log, screenshot dua viewport, serta PDF di `E/final/`.
- [ ] F4. Cocokkan hasil dengan kebutuhan pengguna
  - Tinjau kelima baris di tabel sukses, pengukuran sekitar 60 detik, dan seluruh skenario gagal. Catat gap sisa dengan pemilik dan bukti. Simpan `E/final/acceptance.md`.

## Commit strategy

Gunakan branch `faris/edit-inline`, `faris/quick-capture`, `faris/evidence-preview`, `faris/portfolio-print`, dan `faris/skills-profile`. Sinkronkan basis sebelum paket berikutnya sesuai penugasan. Faris menangani commit, push, dan merge melalui workflow tim. Review setiap paket setelah tes/build hijau, diff diperiksa, serta file bersama dikoordinasikan. Rollback perubahan aplikasi tidak menghapus data Pod dan tidak membuka ulang ACL. Uji pembacaan data tag baru dengan baseline lama sebelum merilis.

## Success criteria

| Hasil | Tugas | Pembuktian | Bukti |
| --- | --- | --- | --- |
| IS-1 | 1–3 | Edit dua kali, refresh, arsip/pulihkan, relasi bukti/review, dan proyek tim. | `E/01/`–`E/03/` |
| IS-2 | 4–5 | Ukur pencatatan, pulihkan draf, uji akun berbeda, retry, dan filter kombinasi. | `E/04/`–`E/05/` |
| IS-3 | 6–7 | Uji satu dari dua bukti, izin lama, PDF/gambar, dan kegagalan ACL. | `E/06/`–`E/07/` |
| IS-4 | 8–9 | Bandingkan preview dan viewer anonim, serta render semua halaman PDF. | `E/08/`–`E/09/` |
| IS-5 | 10–12 | Round-trip data lama/baru, ACL refleksi, fallback avatar, keyboard, dan dua viewport. | `E/10/`–`E/12/` |
