# Pembagian Kerja & Roadmap Pengembangan — TRACE (PBSE)

**Tim Developer:**
- **Dhimas Putra Sulistio** (`dhimas`)
- **Maulana Faris Al Ghifari** (`faris`)

**Fokus dokumen:** Perancangan dan penyelesaian fitur aplikasi **TRACE** sampai 100% tuntas dan siap dipakai end-to-end (bukan pembuatan PPT).  
**Referensi teknis wajib:** `AGENTS.md` (kontrak Solid Pod, 100% `https://schema.org/`, batasan agent & Git), `TRACE.md`, dan `design (1).md`.

---

## 1. Status Baseline Aplikasi Saat Ini (Sudah Selesai di `main`)

Sebelum membagi pekerjaan lanjutan, berikut bagian yang **sudah selesai dan lulus uji** (unit test 8/8 Vitest, `npm run build` 0 error, serta uji end-to-end 2 Solid Pod):

- **Solid Auth & Pod Core:** Login Solid-OIDC (`@inrupt/solid-client-authn-browser@5.0.3` & `@inrupt/solid-client@4.0.0`), Pod discovery (`pim:storage`), inisialisasi `/trace/` aman (`404`/`409`-safe), `saveOrUpdateDatasetAt()` (bebas `412`), dan registrasi `solid:privateTypeIndex`.
- **100% `https://schema.org/` RDF Turtle & JSON-LD:** Seluruh entitas memakai IRI kanonis `https://schema.org/` tanpa custom ontology, dilengkapi modal inspeksi JSON-LD dan ekspor arsip `.jsonld`.
- **Proyek & Kolaborasi Tim:** Buat/lihat/arsip/hapus proyek (`schema:Project`), pengaturan akses bergabung (`Privat` / `Khusus Diundang` / `Terbuka via Link`), undang/cabut anggota (`schema:member`), halaman gabung proyek (`/projects/join` via `schema:sameAs`), serta **Kontribusi Rekan Tim** lintas Pod (`feed-<canonicalProjectId>.ttl` bertipe `schema:Collection`).
- **Kontribusi & Bukti:** Catat/lihat/hapus kontribusi (`schema:CreativeWork`), lampirkan bukti link (`schema:DigitalDocument`) dan upload file ke Pod (`schema:MediaObject`, maks 10 MB), serta kontrol ACL publik/privat.
- **Peer Attestation & Portofolio:** Alur konfirmasi lintas Pod Option B (`schema:Review` + `schema:Rating` di Pod kolaborator pada `/attest?uri=...`), builder portofolio (`schema:Collection`), dan viewer publik tanpa login (`/view?uri=...`).

---

## 2. Aturan Anti-Overlap & Anti-Saling-Menunggu

Agar **Dhimas** dan **Faris** bisa mengerjakan fitur secara **paralel penuh** tanpa saling menunggu dan tanpa konflik merge besar:

1. **Kepemilikan Vertikal per Fitur (End-to-End):**
   - Setiap orang mengerjakan **seluruh lapisan** untuk paket fiturnya sendiri (service RDF + validasi + unit test + komponen UI + halaman).
   - **Jangan** membagi *"satu orang buat service dulu, orang lain menunggu untuk buat UI"*.
2. **Kepemilikan File Eksklusif (Zero File Collision):**
   - Setiap paket di bawah punya daftar file milik eksklusif masing-masing.
   - Untuk file bersama yang sifatnya registrasi (`src/lib/vocab.ts`, `src/types/index.ts`, `src/lib/validation.ts`, `src/lib/jsonld.ts`, `src/App.tsx`, `src/components/layout/AppShell.tsx`), lakukan perubahan secara **additive saja** (tambahkan baris baru di bagian bawah/blok terpisah, jangan ubah kode milik partner).
   - Pada `src/pages/ProjectDetailPage.tsx`, setiap fitur baru wajib dibuat sebagai komponen terpisah lalu dipasang cukup 1 baris (mis. `<ProjectTasksPanel />` milik Dhimas dan `<EditProjectModal />` milik Faris).
3. **Aturan Git & Quality Gate:**
   - Gunakan branch fitur masing-masing: `dhimas/<nama-fitur>` dan `faris/<nama-fitur>`.
   - Selalu `git pull origin main` sebelum memulai paket berikutnya, dan merge ke `main` setiap selesai 1 paket kecil (jangan menumpuk 5 fitur dalam 1 commit raksasa).
   - **Wajib commit atas nama manusia masing-masing** (AI agent tidak boleh menjalankan `git commit` / `git push`).
   - Sebelum merge ke `main`, wajib lolos:
     ```powershell
     npm test        # Semua unit test lulus (termasuk assertPureSchemaOrgDataset)
     npm run build   # tsc -b (0 error) && vite build sukses
     ```

---

## 3. Jalur Kerja Dhimas (Kolaborasi Tugas, Inbox, Keamanan ACL & Inspeksi Solid)

**Fokus:** Memaksimalkan fitur tim lintas Pod (delegasi tugas & penyelesaiannya, inbox terpusat, validasi attestasi ketat, audit & revoke ACL menyeluruh, serta integritas/inspeksi data Solid).  
*Dapat langsung dikerjakan dari D1 sampai D5 tanpa perlu menunggu pekerjaan Faris.*

| Paket | Prioritas | Fitur & Rincian Implementasi | File Eksklusif Dhimas | Kriteria Selesai (Definition of Done) |
|---|---|---|---|---|
| **D1** | **P0** | **Delegasi Tugas Proyek & Tombol "Selesaikan Tugas" → Otomatis Jadi Kontribusi**<br>• Pemilik/anggota proyek bisa memberi tugas ke rekan tim (atau diri sendiri) di halaman proyek.<br>• Pemetaan 100% Schema.org: `schema:Action` (`name`, `description`, `agent` = pemberi tugas, `participant` = penerima, `object` = canonical Project URI, `startTime`, `endTime`, `actionStatus` = `PotentialActionStatus` / `ActiveActionStatus` / `CompletedActionStatus`, `result` = URI `schema:CreativeWork`).<br>• Penyimpanan Solid (zero cross-Pod write): `<assignerPod>/trace/tasks/<uuid>.ttl` + indeks `<assignerPod>/trace/projects/tasks-<canonicalProjectId>.ttl` dengan ACL `read` untuk semua anggota proyek.<br>• Penerima tugas menekan tombol **"Selesaikan Tugas"** → membuka modal cepat yang sudah *pre-filled* (judul, deskripsi, proyek) → langsung menyimpan kontribusi (`schema:CreativeWork`) + bukti opsional ke Pod penerima dan otomatis muncul di Kontribusi Rekan Tim agar pemberi tugas bisa 1-klik **Konfirmasi**. | `src/services/taskService.ts` (baru)<br>`src/components/ui/ProjectTasksPanel.tsx` (baru)<br>`src/__tests__/taskMapping.test.ts` (baru)<br>*(+1 baris mount di `ProjectDetailPage.tsx`)* | • Anggota A bisa memberi tugas ke Anggota B.<br>• Anggota B melihat tugas tersebut di Detail Proyek & klik **"Selesaikan Tugas"** → otomatis menjadi kontribusi di Pod B dan tampil di feed tim.<br>• Pemberi tugas bisa menandai tugas selesai & langsung memberi konfirmasi.<br>• Round-trip RDF + `assertPureSchemaOrgDataset()` lulus. |
| **D2** | **P0** | **Halaman Inbox Permintaan & Tugas (`/requests`)**<br>• Satu halaman terpusat agar pengguna tidak harus mengandalkan copy-paste tautan manual.<br>• Menampilkan 3 seksi otomatis dari semua proyek aktif yang diikuti:<br>  1. **Tugas untuk Kamu** (dari `tasks-<id>.ttl` seluruh rekan proyek).<br>  2. **Kontribusi Rekan yang Belum Kamu Konfirmasi** (dari `feed-<id>.ttl` rekan, dengan tombol langsung **Tinjau & Konfirmasi**).<br>  3. **Riwayat Konfirmasi** yang sudah diberikan/diterima. | `src/services/inboxService.ts` (baru)<br>`src/pages/RequestsPage.tsx` (baru)<br>*(+1 route di `App.tsx` & +1 nav di `AppShell.tsx`)* | • Membuka `/requests` langsung memuat daftar tugas masuk dan kontribusi rekan yang menunggu konfirmasi tanpa menempel URI manual.<br>• Error per-Pod rekan yang tidak bisa dijangkau ditangani anggun tanpa mematahkan daftar lainnya. |
| **D3** | **P0** | **Penguatan Attestasi Lintas Pod & Validasi Ketat Review**<br>• Saat pemilik menautkan URI attestasi, verifikasi dulu bahwa resource tersebut benar-benar `schema:Review`, `schema:itemReviewed` cocok dengan URI kontribusi terkait, dan `schema:author` valid (tolak jika review milik kontribusi lain!).<br>• Ubah default opsi *"Izinkan publik melihat konfirmasi ini"* di `AttestPage` menjadi **nonaktif (privat secara default)** agar aman, tetap bisa dicentang eksplisit oleh peninjau.<br>• Pastikan tombol **Cabut Akses Kolaborator** mencabut akses pada kontribusi, bukti terkait, dan proyek (jika bukan anggota proyek aktif), serta cegah duplikasi attestasi saat retry jaringan. | `src/services/attestationService.ts`<br>`src/pages/AttestPage.tsx` | • Menautkan URI review milik kontribusi lain ditolak dengan pesan error jelas.<br>• Default review tersimpan privat (`read` hanya untuk pemilik kontribusi).<br>• Setelah akses dicabut, peninjau yang me-refresh `/attest?uri=...` mendapat status ditolak (`403`). |
| **D4** | **P1** | **Dashboard Audit Privasi & Perbaikan Revoke Portofolio**<br>• Perbaiki `revokePortfolioAccess()` di `portfolioService.ts`: saat portofolio dicabut, cek seluruh portofolio publik lain yang masih aktif — resource kontribusi/proyek/bukti yang **tidak** dipakai portofolio publik lain otomatis dicabut `public: read`-nya, sedangkan yang masih dipakai portofolio publik lain tetap bisa dibaca.<br>• Laporkan kegagalan ACL parsial ke UI (jangan ditelan `.catch(() => {})` diam-diam pada aksi eksplisit).<br>• Tambah panel **Audit Akses Aktif** di `SettingsPage.tsx` yang menampilkan daftar resource yang sedang terbuka publik/kolaborator beserta tombol **Cabut Akses** 1 klik. | `src/services/portfolioService.ts`<br>`src/pages/SettingsPage.tsx` | • Setelah revoke portofolio, URL langsung kontribusi di jendela Incognito kembali tertutup (`401`/`403`).<br>• Jika 2 portofolio berbagi 1 kontribusi dan 1 portofolio dicabut, portofolio kedua tetap utuh.<br>• Audit Akses di `/settings` menampilkan status ACL nyata dari Pod. |
| **D5** | **P2** | **Integritas File Bukti (`schema:sha256` & `schema:contentSize`) + Solid Inspector (`/inspect`)**<br>• Hitung hash SHA-256 (`crypto.subtle.digest`) dan ukuran file saat upload bukti di `evidenceService.ts`, simpan pada `schema:MediaObject` memakai properti resmi `schema:sha256` & `schema:contentSize`.<br>• Buat halaman `/inspect` untuk menempel sembarang URI `.ttl` publik dari Pod mana pun → tampilkan raw RDF Turtle, JSON-LD `https://schema.org`, dan kartu pratinjau visual (membuktikan interoperabilitas & portabilitas data). | `src/services/evidenceService.ts`<br>`src/pages/InspectPage.tsx` (baru)<br>*(+1 route di `App.tsx`)* | • File bukti yang diunggah menyimpan `schema:sha256` dan `schema:contentSize` valid Schema.org.<br>• Sembarang URI kontribusi/portofolio publik bisa dibaca dan diinspeksi di `/inspect` tanpa login. |

---

## 4. Jalur Kerja Faris (Edit Inline, Pencatatan Cepat, Bukti, Portofolio PDF & UX/UI)

**Fokus:** Memaksimalkan pengalaman pengguna sehari-hari — edit inline, logging < 1 menit, kontrol pilihan bukti per undangan, preview file langsung, ekspor PDF CV/Portofolio, refleksi/keahlian, dan polish responsif/aksesibilitas.  
*Dapat langsung dikerjakan dari F1 sampai F5 tanpa perlu menunggu pekerjaan Dhimas.*

| Paket | Prioritas | Fitur & Rincian Implementasi | File Eksklusif Faris | Kriteria Selesai (Definition of Done) |
|---|---|---|---|---|
| **F1** | **P0** | **Edit Proyek & Edit Kontribusi Inline + Arsip Kontribusi**<br>• Sambungkan `updateProject()` dan `updateContribution()` (yang sudah siap memakai `saveOrUpdateDatasetAt`) ke modal/form edit di `ProjectsPage`, `ProjectDetailPage`, dan `ContributionDetailPage`.<br>• Tambah opsi **Arsipkan / Pulihkan** kontribusi (`creativeWorkStatus: 'Archived' | 'Recorded'`) dan dialog konfirmasi hapus yang menjelaskan konsekuensinya pada bukti & attestasi.<br>• Jika kontribusi yang sudah memiliki attestasi hendak diedit, tampilkan pemberitahuan jujur sebelum simpan bahwa `dateModified` akan diperbarui dan menandai attestasi sebagai *"perlu ditinjau ulang"*. | `src/components/ui/EditProjectModal.tsx` (baru)<br>`src/components/ui/EditContributionModal.tsx` (baru)<br>`src/pages/ProjectsPage.tsx`<br>`src/pages/ContributionDetailPage.tsx`<br>*(+1 tombol trigger di `ProjectDetailPage.tsx`)* | • Pemilik bisa mengedit judul, peran, tanggal, kategori, deskripsi, dan output pada proyek maupun kontribusi.<br>• Perubahan tersimpan ke Pod dan bertahan setelah refresh (0 error `412`).<br>• Arsip proyek tidak menghapus kontribusi di dalamnya. |
| **F2** | **P0** | **Template Cepat Kontribusi (< 1 Menit), Draft Autosave & Filter Lanjutan**<br>• Tambah chip **Template Cepat** di atas form *Catat Kontribusi* (Panitia Acara, Tugas Kelompok, Pengembangan Fitur, Riset/Lab, Magang) yang mengisi kategori & panduan deskripsi konkret.<br>• Simpan otomatis draf form yang sedang diketik ke `localStorage` (`trace:contributionDraft`) agar input tidak hilang jika koneksi putus atau halaman ter-refresh, dan hapus otomatis setelah berhasil tersimpan ke Pod.<br>• Lengkapi filter di `ContributionsPage` berdasarkan **Proyek**, **Kategori**, **Status Bukti** (dengan/tanpa bukti), dan **Status Konfirmasi** (dikonfirmasi / self-reported), plus tombol *Coba Lagi* jika simpan gagal. | `src/components/ui/ContributionTemplates.tsx` (baru)<br>`src/pages/ContributionsPage.tsx` | • Mahasiswa bisa mencatat kontribusi baru dari nol sampai tersimpan dalam waktu ~1 menit.<br>• Jika halaman di-refresh sebelum simpan, draf form masih utuh.<br>• Filter kombinasi bekerja akurat dan menampilkan empty state yang sesuai. |
| **F3** | **P0** | **Pilihan Bukti per Undangan Konfirmasi & Preview Bukti Inline (PDF/Gambar)**<br>• Di form *"Minta Konfirmasi dari Rekan"* pada `ContributionDetailPage`, tambahkan checklist **pilih bukti mana saja** yang akan diberikan izin baca ke peninjau (jangan otomatis membuka semua bukti jika ada file sensitif!).<br>• Tampilkan ringkasan cakupan sebelum klik *Beri Akses & Buat Link* (resource apa saja yang akan terlihat peninjau).<br>• Buat modal **Preview Bukti Inline** (`EvidencePreviewModal.tsx`) agar gambar (`image/*`) dan dokumen PDF (`application/pdf`) yang tersimpan di Pod bisa langsung dilihat di dalam aplikasi via authenticated blob URL, lengkap dengan info ukuran file & status privasi. | `src/components/ui/EvidenceCard.tsx`<br>`src/components/ui/EvidencePreviewModal.tsx` (baru)<br>`src/pages/ContributionDetailPage.tsx` | • Saat meminta konfirmasi dengan 1 dari 2 bukti dicentang, hanya bukti yang dicentang yang mendapat ACL baca peninjau.<br>• File gambar & PDF bisa dipreview langsung di modal tanpa wajib diunduh, dengan pesan error jelas jika gagal diambil. |
| **F4** | **P1** | **Ekspor Portofolio & CV ke PDF (Print-Ready) + Sinkronisasi Live Preview**<br>• Tambahkan tombol **"Cetak / Simpan PDF"** di `PortfolioPage` dan `PublicPortfolioPage`.<br>• Rancang stylesheet `@media print` di `src/index.css` agar hasil PDF tampil bersih layaknya CV/Portofolio profesional (menyembunyikan sidebar, bottom nav, dan tombol aksi; menampilkan profil, ringkasan proyek, daftar kontribusi, URL bukti lengkap, status konfirmasi rekan, dan sumber URI Pod).<br>• Pastikan **Live Preview** di `PortfolioPage` menampilkan bukti & ringkasan persis sama dengan yang akan dilihat penerima di `PublicPortfolioPage` (`/view?uri=...`), termasuk membedakan jelas keadaan *kosong*, *akses ditolak (401/403)*, dan *gangguan jaringan*. | `src/pages/PortfolioPage.tsx`<br>`src/pages/PublicPortfolioPage.tsx`<br>`src/index.css` | • Klik **"Cetak / Simpan PDF"** menghasilkan dokumen rapi tanpa elemen UI navigasi yang terpotong.<br>• Tampilan live preview di builder konsisten 100% dengan tampilan publik di `/view?uri=...`. |
| **F5** | **P2** | **Refleksi Pembelajaran, Tag Keahlian, Profil WebID & Polish Responsif/WCAG**<br>• Tambah field opsional **Tag Keahlian** (disimpan sebagai multi-nilai `schema:keywords`) dan **Catatan Refleksi Pribadi** (privat, disimpan pada `schema:disambiguatingDescription`) di form & detail kontribusi.<br>• Tampilkan avatar profil WebID (`foaf:img` / `vcard:hasPhoto` / `schema:image`) di `AppShell` dan `DashboardPage`, serta percantik kartu ringkasan dan empty states sesuai `design (1).md`.<br>• Lakukan audit & perbaikan aksesibilitas (WCAG 2.2 AA): navigasi keyboard (`Tab`/`Escape` pada semua modal), kontras warna, label form, ukuran tombol sentuh mobile ≥ 44px, serta tampilan 375px (mobile) & 1280px (desktop). | `src/pages/DashboardPage.tsx`<br>`src/pages/LandingPage.tsx`<br>`src/components/layout/AppShell.tsx` | • Seluruh alur utama bisa dijalankan nyaman di HP maupun desktop serta lewat keyboard.<br>• Tag keahlian & refleksi tersimpan murni Schema.org dan lulus unit test.<br>• Tidak ada teks terpotong, modal bisa ditutup dengan `Escape`, dan status selalu memakai ikon + teks. |

---

## 5. Peta Kepemilikan File (Cek Cepat Anti-Konflik)

| Wilayah File | Pemilik Utama | Aturan Edit |
|---|---|---|
| `src/services/taskService.ts`, `inboxService.ts`, `attestationService.ts`, `portfolioService.ts`, `evidenceService.ts` | **Dhimas** | Eksklusif Dhimas |
| `src/components/ui/ProjectTasksPanel.tsx`, `src/pages/RequestsPage.tsx`, `AttestPage.tsx`, `SettingsPage.tsx`, `InspectPage.tsx` | **Dhimas** | Eksklusif Dhimas |
| `src/components/ui/EditProjectModal.tsx`, `EditContributionModal.tsx`, `ContributionTemplates.tsx`, `EvidenceCard.tsx`, `EvidencePreviewModal.tsx` | **Faris** | Eksklusif Faris |
| `src/pages/DashboardPage.tsx`, `LandingPage.tsx`, `ProjectsPage.tsx`, `ContributionsPage.tsx`, `ContributionDetailPage.tsx`, `PortfolioPage.tsx`, `PublicPortfolioPage.tsx`, `src/index.css` | **Faris** | Eksklusif Faris |
| `src/lib/vocab.ts`, `src/types/index.ts`, `src/lib/validation.ts`, `src/lib/jsonld.ts`, `src/App.tsx`, `src/components/layout/AppShell.tsx`, `src/pages/ProjectDetailPage.tsx` | **Bersama (Additive Only)** | Hanya tambah baris baru/komponen slot, koordinasikan di chat sebelum merge |

---

## 6. Urutan Eksekusi Paralel & Titik Sinkronisasi (3 Gelombang)

Kedua developer berjalan **bersamaan di setiap gelombang** tanpa saling menunggu:

### Gelombang 1 — Fitur Inti Tim & Edit Lengkap (P0)
- **Dhimas:** Kerjakan **D1** (Delegasi Tugas + tombol *Selesaikan Tugas → Kontribusi*) lalu **D2** (Inbox `/requests`).
- **Faris:** Kerjakan **F1** (Edit Inline Proyek & Kontribusi + Arsip) lalu **F2** (Template Cepat < 1 menit + Draft Autosave + Filter).
- **Titik Sinkronisasi 1 (Merge ke `main`):** Merge kedua branch, jalankan `npm test && npm run build`, uji cepat 1 alur: buat proyek → beri tugas → selesaikan tugas → edit kontribusi.

### Gelombang 2 — Keamanan Bukti, Attestasi & Portofolio PDF (P0–P1)
- **Dhimas:** Kerjakan **D3** (Validasi ketat review & default privat) lalu **D4** (Perbaikan revoke portofolio & Audit ACL di Settings).
- **Faris:** Kerjakan **F3** (Checklist bukti per undangan + Preview PDF/Gambar inline) lalu **F4** (Cetak/Simpan PDF Portofolio + sinkronisasi live preview).
- **Titik Sinkronisasi 2 (Merge ke `main`):** Uji bersama 2 Pod (Window Normal + Incognito): pilih 1 dari 2 bukti → minta konfirmasi → review privat → publish portofolio → cek PDF → revoke portofolio & pastikan URL lama kembali `401`/`403`.

### Gelombang 3 — Polish Akhir & Uji Lintas Pod Menyeluruh (P2)
- **Dhimas:** Kerjakan **D5** (SHA-256 bukti + halaman `/inspect`).
- **Faris:** Kerjakan **F5** (Refleksi & Tag Keahlian + Avatar WebID + Polish Mobile/WCAG).
- **Titik Sinkronisasi Akhir (Release Candidate di `main`):** Uji end-to-end berdua menggunakan CSS lokal (`http://localhost:3000`) dan provider publik (`https://solidcommunity.net`), perbarui `README.md` sesuai fitur final.

---

## 7. Checklist Uji End-to-End Sebelum Aplikasi Dinyatakan Selesai

Jalankan berdua di 1 laptop dengan **Window Normal (Akun 1)** + **Window Incognito (Akun 2)**:

```powershell
# Terminal 1: Community Solid Server lokal (persisten)
npx @solid/community-server -p 3000 -c @css:config/file.json -f ./solid-local-data

# Terminal 2: TRACE dev server
npm run dev
```

- [ ] **Koneksi & Pod Init:** Kedua akun berhasil login, menemukan Pod, dan inisialisasi `/trace/` tanpa error `400`/`409`.
- [ ] **Proyek & Gabung Tim:** Akun 1 membuat proyek, mengeditnya, mengundang Akun 2, dan Akun 2 berhasil bergabung lewat `/projects/join?uri=...`.
- [ ] **Tugas → Kontribusi:** Akun 1 memberi tugas ke Akun 2 → Akun 2 melihatnya di `/requests` & Detail Proyek → klik **"Selesaikan Tugas"** → otomatis tersimpan sebagai kontribusi + bukti di Pod Akun 2 dan tampil di **Kontribusi Rekan Tim** milik Akun 1.
- [ ] **Bukti & Preview:** Unggah file PDF/gambar (tersimpan dengan `schema:sha256` & `schema:contentSize`) dan tautan eksternal, lalu buka lewat modal preview inline.
- [ ] **Attestasi Selektif:** Akun 2 memilih 1 dari 2 bukti untuk diminta konfirmasi → Akun 1 meninjau di `/attest`, hanya melihat bukti yang dipilih, dan mengirim `schema:Review` (privat secara default) → Akun 2 menautkan review → uji penolakan URI review milik kontribusi lain.
- [ ] **Edit Material:** Akun 2 mengedit kontribusi yang sudah dikonfirmasi → muncul peringatan dan badge *"diperbarui setelah konfirmasi"*.
- [ ] **Portofolio, PDF & Revoke:** Akun 2 membuat portofolio, cek live preview, ekspor PDF, buka `/view?uri=...` di jendela anonim, lalu klik **Cabut Publik** → pastikan `/view` dan URL kontribusi terkait kembali `401`/`403` (kecuali masih dipakai portofolio publik lain).
- [ ] **Inspeksi & Kualitas Kode:** Uji `/inspect` dengan 1 URI publik; jalankan `npm test` (semua lulus + 100% `https://schema.org/`) dan `npm run build` (0 error).
