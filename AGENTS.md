# AGENTS.md — Panduan Lengkap AI Agent & Kolaborasi Tim TRACE

Dokumen ini adalah **sumber kebenaran utama (single source of truth)** bagi setiap AI coding agent maupun developer yang bekerja pada repositori **PBSE-Trace (TRACE)**. Wajib dibaca sebelum mengubah kode, menambah fitur, atau menyentuh struktur data Solid Pod.

---

## 1. Identitas & Visi Proyek

- **Nama Produk:** TRACE — *Your Contributions, Documented.*
- **Kategori:** Personal Contribution Record & Evidence-Backed Portfolio berbasis **Solid Pod** (Decentralized Web).
- **Mata Kuliah:** Platform Based Software Engineering (PBSE), Semester 5 — UGM.
- **Tim Developer (2 Orang):**
  - **Dhimas Putra Sulistio** (`dhimas`)
  - **Maulana Faris Al Ghifari** (`faris`)
- **Dokumen Referensi Pendukung:**
  - `TRACE.md` — Product Concept, PRD, MVP Blueprint, Trust Model, Demo Scenario.
  - `design (1).md` — Design System, Color Tokens, Accessibility (WCAG 2.2 AA), Screen Specs.
  - `README.md` — Setup & ringkasan fitur.

### Tesis Inti Produk
TRACE membantu mahasiswa/individu mendokumentasikan kontribusi nyata di proyek kuliah, kepanitiaan, organisasi, riset, atau magang — lengkap dengan bukti nyata, konfirmasi kolaborator, dan portofolio selektif — yang **tersimpan 100% di Solid Pod milik masing-masing pengguna**, tanpa server/database pusat.

---

## 2. Tech Stack & Aturan Versi Kritis

| Layer | Paket / Teknologi | Versi & Catatan Penting |
|---|---|---|
| Framework | React + TypeScript | `react@^18.3.1`, `typescript@^5.5.3` |
| Build Tool | Vite | `vite@^5.4.8` |
| Styling | Tailwind CSS | `tailwindcss@^3.4.13` (`clsx`, `tailwind-merge`) |
| Routing | React Router | `react-router-dom@^6.26.0` (future flags v7 aktif di `src/App.tsx`) |
| Icons | Lucide React | `lucide-react@^0.447.0` *(wajib cek eksistensi ikon di versi ini — contoh: pakai `BadgeCheck`, bukan `MessageSquareCheck`)* |
| Validasi Input | Zod | `zod@^4.x` (semua input form wajib divalidasi sebelum ditulis ke Pod) |
| Testing | Vitest | `vitest@^2.1.8` *(JANGAN upgrade ke `vitest@5` selama masih pakai `vite@5` — konflik peer dependency!)* |
| Solid Auth | `@inrupt/solid-client-authn-browser` | **WAJIB `>= 5.0.3`** |
| Solid Data | `@inrupt/solid-client` | **WAJIB `>= 4.0.0`** |

### Peringatan Kritis Versi Solid SDK (Lesson Learned)
- **JANGAN pernah downgrade `@inrupt/solid-client-authn-browser` ke `2.x`!** Versi `2.3.0` memiliki bug yang menganggap `client_secret_expires_at: 0` (standar RFC 7591 dari Community Solid Server v7 / `solidcommunity.net`) sebagai *expired*, menyebabkan `POST /.oidc/reg` gagal dengan `HTTP 400 invalid_redirect_uri: "redirect_uris must only contain strings"` saat redirect callback. Versi `5.0.3+` sudah memperbaiki bug ini (`expirationDate !== 0`).

---

## 3. Arsitektur Solid Pod & Aturan Implementasi

### 3.1 Struktur Container di Solid Pod (1 `.ttl` per Entitas)

```text
<podRoot>/
└── trace/                                      # Container utama (WAJIB privat!)
    ├── projects/
    │   ├── <uuid>.ttl                          # 1 file per schema:Project
    │   └── feed-<canonicalProjectId>.ttl       # schema:Collection: feed kontribusi user untuk 1 proyek tim
    ├── contributions/
    │   └── <uuid>.ttl                          # 1 file per schema:CreativeWork
    ├── evidence/
    │   ├── <uuid>.ttl                          # 1 file metadata per schema:MediaObject | DigitalDocument
    │   └── files/
    │       └── <uuid>-<sanitizedFilename>      # File binary bukti (PDF, gambar, dll., maks 10 MB)
    ├── attestations/
    │   └── <uuid>.ttl                          # 1 file per schema:Review (ditulis di Pod kolaborator!)
    └── portfolios/
        └── <uuid>.ttl                          # 1 file per schema:Collection (portofolio publik selektif)
```

*(Untuk fitur tambahan Delegasi Tugas di Bagian 7, container baru dapat ditambahkan di `<podRoot>/trace/tasks/<uuid>.ttl` atau `tasks-<canonicalProjectId>.ttl` dengan pola identik.)*

### 3.2 Aturan Wajib Solid Protocol (JANGAN DILANGGAR)

1. **1 Resource `.ttl` per Entitas:**
   - Di Solid, Access Control (WAC/ACP) berlaku di level **resource (file)**, bukan per baris. Jangan pernah menggabungkan semua proyek atau kontribusi ke satu file besar.
2. **WAJIB gunakan `saveOrUpdateDatasetAt()` untuk memperbarui file `.ttl` yang sudah ada:**
   - Memanggil `saveSolidDatasetAt(uri, createSolidDataset()...)` pada resource yang sudah ada menyebabkan `@inrupt/solid-client` mengirim header `If-None-Match: *` → **`HTTP 412 Precondition Failed`**.
   - Selalu gunakan helper `saveOrUpdateDatasetAt(uri, (base) => entityToDataset(entity, base), session.fetch)` dari `src/lib/solid.ts` yang otomatis melakukan `GET` (menjaga ETag & metadata server) → `removeThing` → `setThing` → `saveSolidDatasetAt` (`PATCH 205`).
3. **Inisialisasi Container Aman (`404`-only & `409`-safe):**
   - `ensureContainer()` di `src/lib/solid.ts` **hanya** memanggil `createContainerAt()` saat error benar-benar `HTTP 404`, dan menganggap `409`/`412` sebagai idempoten jika terjadi *concurrent call*.
   - Di `AuthContext.tsx`, `initializedWebIdRef.current` **harus** di-set sebelum `await` di `bootstrapPod()` untuk mencegah React 18 `StrictMode` memicu double-init (`409 Conflict`).
4. **OIDC Callback Singleton & Clean Storage:**
   - `handleIncomingRedirect()` di `AuthContext.tsx` **harus** tetap dibungkus singleton promise `resolveIncomingRedirect()` agar React 18 `StrictMode` double-mount tidak membatalkan token exchange.
   - `redirectUrl` pada `session.login()` **harus** kanonis (`<origin>/settings`) dan rute tujuan sebelum login disimpan di `sessionStorage` (`POST_LOGIN_PATH_KEY`) agar halaman seperti `/projects/join?uri=...` dan `/attest?uri=...` otomatis kembali ke tujuan setelah login.
5. **Cross-Pod Principle — Setiap User Hanya Menulis ke Pod Miliknya Sendiri:**
   - Jangan pernah meminta atau memberikan izin `write`/`append` lintas Pod antar pengguna.
   - **Peer Attestation (Option B):** Kolaborator menulis `schema:Review` di Pod-nya sendiri, lalu memberi ACL `read` ke pemilik kontribusi (dan opsional `public: read`).
   - **Join Project & Team Feed:** Anggota menyimpan salinan proyek tertaut (`schema:sameAs`) dan feed kontribusi per proyek (`feed-<canonicalProjectId>.ttl`) di Pod-nya sendiri dengan ACL `read` khusus rekan tim proyek tersebut.
6. **Zero Over-Exposure ACL:**
   - **JANGAN PERNAH** membuka `public: read` pada `/trace/`, `/trace/projects/`, atau `/trace/contributions/`.
   - ACL publik (`setResourcePublicRead`) atau kolaborator (`setResourceAgentRead`) **hanya** diterapkan pada file `.ttl` / file binary spesifik yang dipilih user.
7. **Auto-Unwrap Link Undangan (`unwrapResourceUri`):**
   - Semua input URI dari user (Join Project, Attest, Viewer) wajib melewati `unwrapResourceUri()` dari `src/lib/utils.ts` agar menempelkan link penuh (`http://.../projects/join?uri=...`) maupun URI `.ttl` langsung sama-sama bekerja tanpa 404 di Vite.

---

## 4. Kontrak Data: 100% Pure `https://schema.org/` (WAJIB!)

### Aturan Ketat Vocabulary
- **100% kelas dan properti domain WAJIB menggunakan IRI kanonis `https://schema.org/...`** (bukan `http://schema.org/`, dan **NOL** custom namespace seperti `trace:`).
- Namespace standar lain hanya boleh dipakai untuk fungsi infrastruktur Solid/RDF:
  - `rdf:type` (`http://www.w3.org/1999/02/22-rdf-syntax-ns#type`)
  - `foaf:name`, `vcard:fn` (baca profil WebID)
  - `solid:privateTypeIndex`, `solid:TypeRegistration`, `solid:forClass`, `solid:instanceContainer` (Solid Type Index)
- Semua konstanta IRI **wajib** didaftarkan terpusat di `src/lib/vocab.ts`.
- Setiap entitas baru **wajib** memiliki:
  1. Pure mapper `entityToDataset` & `datasetToEntity` (terpisah dari network I/O agar mudah di-unit-test).
  2. Serializer JSON-LD di `src/lib/jsonld.ts` (`"@context": "https://schema.org"`).
  3. Unit test round-trip di `src/__tests__/schemaMapping.test.ts` yang memanggil **`assertPureSchemaOrgDataset(ds)`** (menjamin 100% predicate hanya `rdf:type` atau `https://schema.org/*`).

### Pemetaan Schema.org Saat Ini (Terverifikasi)

| Entitas TRACE | Tipe `https://schema.org/` | Properti Utama yang Dipakai |
|---|---|---|
| **Project** | `#doc`: `DigitalDocument` → `mainEntity` → `#it`: `Project`, `#role` & `#member-N`: `OrganizationRole`, `#org`: `Organization`, `#audience`: `Audience` | `identifier`, `name`, `description`, `keywords`, `foundingDate`, `dissolutionDate`, `founder`, `sameAs` (jika joined), `member`, `parentOrganization`, `roleName`, `startDate`, `endDate`, `dateCreated`, `dateModified`, `creativeWorkStatus`, `schemaVersion`, `audience`, `audienceType` |
| **Contribution** | `#it`: `CreativeWork`, `#audience`: `Audience` | `identifier`, `name`, `description`, `abstract` (output), `author` (WebID), `about` (Project URI), `keywords` (category), `temporalCoverage` (ISO interval `YYYY-MM-DD/YYYY-MM-DD` atau `YYYY-MM-DD/..`), `hasPart` (Evidence URIs), `review` (Attestation URIs), `creativeWorkStatus`, `dateCreated`, `dateModified`, `schemaVersion`, `audience` |
| **Evidence (File)** | `#it`: `MediaObject`, `#audience`: `Audience` | `identifier`, `name`, `description`, `contentUrl` (binary URL di Pod), `encodingFormat` (MIME), `uploadDate`, `dateCreated`, `isPartOf` (Contribution URI), `audience` |
| **Evidence (Link)** | `#it`: `DigitalDocument`, `#audience`: `Audience` | `identifier`, `name`, `description`, `url` (external URL), `dateCreated`, `isPartOf` (Contribution URI), `audience` |
| **Attestation** | `#it`: `Review`, `#rating`: `Rating` | `identifier`, `itemReviewed` (Contribution URI), `author` (attester WebID), `reviewAspect` (cakupan), `reviewBody` (komentar), `reviewRating`, `ratingValue` (teks: `confirmed` \| `partially-confirmed` \| `disputed`, **TANPA angka skor**), `alternateName`, `ratingExplanation`, `dateCreated`, `schemaVersion` |
| **Portfolio** | `#it`: `Collection`, `#audience`: `Audience` | `identifier`, `name`, `description`, `author`, `hasPart` (Contribution URIs terpilih), `dateCreated`, `dateModified`, `schemaVersion`, `audience` |
| **Team Feed (per proyek)** | `#it`: `Collection` | `identifier` (canonical project ID), `name`, `about` (canonical Project URI), `author` (member WebID), `hasPart` (Contribution URIs user di proyek ini), `dateModified`, `schemaVersion` |

---

## 5. Batasan Proyek & Aturan Kerja Sama Tim (Dhimas & Faris)

### 5.1 Batasan Mutlak untuk AI Agent
1. **DILARANG `git commit` dan `git push`!**
   - AI agent **TIDAK BOLEH** menjalankan `git commit`, `git push`, `git tag`, atau `git merge` ke `main`.
   - AI agent hanya boleh membaca status (`git status`, `git diff`, `git log`) dan menyiapkan rancangan commit message agar seluruh riwayat kontributor Git tetap **100% manusia (Dhimas & Faris)**.
2. **DILARANG membuat backend/database pusat.**
   - Seluruh penyimpanan data proyek, kontribusi, bukti, tugas, attestasi, dan portofolio harus tetap berjalan langsung dari browser ke Solid Pod pengguna.
3. **DILARANG melanggar kontrak Schema.org.**
   - Jangan menambahkan properti fiktif yang tidak ada di `https://schema.org/`. Verifikasi eksistensi serta *domain/range* properti di `https://schema.org/` sebelum menambahkannya ke `src/lib/vocab.ts`.
4. **DILARANG menambahkan gamifikasi / skor kontribusi / klaim palsu:**
   - Tidak boleh ada *"contribution score"*, *leaderboard*, *streak*, peringkat mahasiswa, atau badge hijau bertuliskan *"100% Verified"*.
   - Selalu pertahankan 3 dimensi status yang jujur: **Self-reported**, **Bukti terlampir**, dan **Konfirmasi rekan** (`Dikonfirmasi rekan` / `Dikonfirmasi sebagian` / `Perlu klarifikasi`).
5. **DILARANG membuat task manager raksasa (Jira/Trello clone):**
   - Fitur tugas (lihat Bagian 7.1) harus tetap **ringan dan berorientasi kontribusi** (*task → selesai → otomatis menjadi catatan kontribusi + bukti + siap dikonfirmasi*). Tidak perlu sprint planning, story points, burndown chart, atau tracking jam kerja.
6. **Keamanan & Aksesibilitas:**
   - Validasi seluruh input user dengan Zod (`src/lib/validation.ts`) sebelum menulis ke Pod.
   - Jangan pernah merender HTML mentah dari input user (`dangerouslySetInnerHTML` dilarang).
   - Patuhi palet warna, tipografi, dan aturan WCAG 2.2 AA di `design (1).md` (status selalu kombinasi **ikon + teks**, bukan warna saja; tombol/input nyaman disentuh di mobile ≥ 44px).
7. **Quality Gate Sebelum Selesai Tugas:**
   - Setiap perubahan kode wajib lolos:
     ```powershell
     npm test        # Semua unit test Vitest lulus (termasuk assertPureSchemaOrgDataset)
     npm run build   # tsc -b (0 error) && vite build sukses
     ```

### 5.2 Aturan Kolaborasi Git untuk 2 Developer (Dhimas & Faris)
- **File sensitif / dilarang di-commit:** `.env`, `solid-local-data/`, `*.tsbuildinfo`, `dist/` (sudah diatur di `.gitignore`).
- **Branching:**
  - `main` adalah branch stabil untuk demo/rilis.
  - Gunakan branch terpisah per fitur/orang: mis. `dhimas/<nama-fitur>` dan `faris/<nama-fitur>`.
  - Selalu `git pull origin main` sebelum mulai fitur baru untuk meminimalkan konflik.
- **Koordinasi File Bersama (Shared Touchpoints):**
  - File yang sering disentuh bersamaan: `src/lib/vocab.ts`, `src/types/index.ts`, `src/lib/validation.ts`, `src/lib/jsonld.ts`, dan `src/App.tsx`.
  - **Aturan:** Jika satu orang menambah fitur baru, buat file service baru (`src/services/<fitur>Service.ts`) dan komponen/halaman baru (`src/components/...`, `src/pages/...`) secara modular agar konflik merge di file bersama seminimal mungkin.

### 5.3 Panduan Testing Lokal (1 Device, 2 Akun Pod)
Jalankan 2 server lokal:
```powershell
# Terminal 1: Community Solid Server lokal (persisten ke folder solid-local-data/)
npx @solid/community-server -p 3000 -c @css:config/file.json -f ./solid-local-data

# Terminal 2: TRACE frontend
npm run dev
```
Untuk menguji fitur lintas Pod (Invite/Join Project, Kontribusi Rekan Tim, Tugas Tim, Peer Attestation) di **1 device tanpa login-logout**:
- **Window Normal:** login sebagai Akun 1 (mis. `nara@example.com`).
- **Window Incognito (`Ctrl + Shift + N`):** login sebagai Akun 2 (mis. `budi@example.com`).

---

## 6. Peta Codebase Saat Ini

```text
src/
├── App.tsx                             # Router utama (10 route aktif)
├── main.tsx                            # Entry point (React StrictMode)
├── vite-env.d.ts                       # Tipe import.meta.env
├── contexts/
│   └── AuthContext.tsx                 # Solid-OIDC singleton auth, Pod discovery, auto-init /trace/
├── hooks/
│   ├── useSolidAuth.ts                 # Hook akses sesi, WebID, Pod URL, profil
│   ├── useProjects.ts                  # State & mutasi schema:Project
│   └── useContributions.ts             # State & mutasi schema:CreativeWork
├── lib/
│   ├── vocab.ts                        # Konstanta IRI kanonis 100% https://schema.org/
│   ├── solid.ts                        # Pod discovery, 404/409-safe init, saveOrUpdateDatasetAt, ACL universalAccess
│   ├── validation.ts                   # Skema validasi Zod + validasi file bukti (maks 10 MB)
│   ├── jsonld.ts                       # Serializer JSON-LD valid (@context: "https://schema.org") + ekspor arsip
│   └── utils.ts                        # Format tanggal, temporalCoverage, unwrapResourceUri, sanitasi nama file
├── services/
│   ├── projectService.ts               # CRUD Project, visibility ACL, invite/remove member, joinSharedProject
│   ├── projectFeedService.ts           # Per-project schema:Collection feed & pembacaan kontribusi rekan lintas Pod
│   ├── contributionService.ts          # CRUD Contribution, link evidence/attestation, visibility ACL
│   ├── evidenceService.ts              # Link eksternal (DigitalDocument) & upload file binary (MediaObject)
│   ├── attestationService.ts           # Cross-Pod Option B schema:Review + schema:Rating & grant/revoke ACL
│   └── portfolioService.ts             # Curated schema:Collection portfolio + unauthenticated public reader
├── components/
│   ├── layout/AppShell.tsx             # Sidebar desktop + bottom nav mobile + indikator status Solid Pod
│   └── ui/
│       ├── StatusBadge.tsx             # Badge 3 dimensi (Self-reported / Bukti / Konfirmasi) + VisibilityBadge
│       ├── EvidenceCard.tsx            # Kartu bukti + download file terproteksi via session.fetch
│       ├── JsonLdPreviewModal.tsx      # Inspeksi JSON-LD Schema.org + link validator.schema.org
│       └── PodConnectPrompt.tsx        # Gate login Pod + POST_LOGIN_PATH_KEY + ErrorBanner + EmptyState
├── pages/
│   ├── LandingPage.tsx                 # Halaman pengenalan produk
│   ├── DashboardPage.tsx               # Ringkasan proyek aktif, kontribusi terbaru, prompt kelengkapan bukti
│   ├── ProjectsPage.tsx                # Daftar proyek, buat proyek (+ ACL), tombol Gabung Proyek
│   ├── ProjectDetailPage.tsx           # Detail proyek, ACL bergabung, undang/cabut anggota, kontribusi sendiri & rekan tim
│   ├── JoinProjectPage.tsx             # /projects/join?uri=... — gabung proyek lewat schema:sameAs
│   ├── ContributionsPage.tsx           # Daftar kontribusi, filter, form cepat catat kontribusi + sync team feed
│   ├── ContributionDetailPage.tsx      # Detail kontribusi, manager bukti, minta konfirmasi (pilih rekan proyek), ACL
│   ├── AttestPage.tsx                  # /attest?uri=... — review kontribusi rekan & simpan schema:Review di Pod sendiri
│   ├── PortfolioPage.tsx               # Builder portofolio + live preview + publikasi/cabut ACL
│   ├── PublicPortfolioPage.tsx         # /view?uri=... — viewer publik tanpa login
│   └── SettingsPage.tsx                # Koneksi Solid Pod, preset IdP, multi-Pod, struktur /trace/, ekspor JSON-LD
└── __tests__/
    └── schemaMapping.test.ts           # 8 unit test round-trip RDF Turtle + assertPureSchemaOrgDataset + Zod
```

---

## 7. Deklarasi Fitur Tambahan yang Direkomendasikan (Roadmap Pengembangan)

Seluruh fitur tambahan di bawah ini dirancang untuk **memaksimalkan nilai guna TRACE** bagi mahasiswa & tim proyek sambil tetap 100% patuh pada **Solid Pod** dan **`https://schema.org/`**.

> Setiap fitur mencantumkan **pemetaan Schema.org terverifikasi**, **desain Solid Pod**, serta **rekomendasi pembagian kerja (Dhimas vs Faris)** agar bisa dikerjakan paralel tanpa bentrok.

---

### Prioritas 1 (Dampak Tertinggi untuk Penggunaan Tim & Demo PBSE)

#### F1. Delegasi Tugas Proyek & Tombol "Selesaikan Tugas" → Otomatis Jadi Kontribusi
- **Tujuan:** Ketua/anggota proyek dapat memberikan tugas spesifik ke anggota proyek lain (atau diri sendiri), dan penerima tugas dapat memperbarui status serta menekan tombol **"Selesaikan Tugas"** yang **langsung mengubah tugas tersebut menjadi catatan kontribusi (`schema:CreativeWork`) lengkap dengan bukti** — menjembatani celah antara *diberi tugas* dan *tercatat sebagai kontribusi*.
- **100% Pemetaan `https://schema.org/`:**
  - Tipe utama: `https://schema.org/Action`
  - Properti:
    - `schema:identifier` → UUID tugas
    - `schema:name` → judul tugas (mis. *"Buat desain poster seminar"*)
    - `schema:description` → rincian/ekspektasi tugas
    - `schema:agent` → WebID pemberi tugas (*assigner*)
    - `schema:participant` → WebID penerima tugas (*assignee*)
    - `schema:object` → canonical `schema:Project` URI
    - `schema:startTime` → waktu penugasan (`xsd:dateTime`)
    - `schema:endTime` → tenggat waktu / waktu selesai (`xsd:dateTime`, opsional)
    - `schema:actionStatus` → enum resmi `https://schema.org/ActionStatusType`:
      - `https://schema.org/PotentialActionStatus` (*Belum dikerjakan*)
      - `https://schema.org/ActiveActionStatus` (*Sedang dikerjakan*)
      - `https://schema.org/CompletedActionStatus` (*Selesai*)
    - `schema:result` → URI ke `schema:CreativeWork` (Contribution yang dibuat saat penerima klik **"Selesaikan Tugas"**!)
- **Arsitektur Solid (Zero Cross-Pod Write!):**
  - Pemberi tugas menyimpan `schema:Action` di Pod-nya sendiri pada `<assignerPod>/trace/tasks/<uuid>.ttl` + indeks `<assignerPod>/trace/projects/tasks-<canonicalProjectId>.ttl` (`schema:Collection`) dengan ACL `read` untuk semua anggota proyek.
  - Di halaman **Detail Proyek**, tab/seksi **"Tugas Proyek"** membaca `tasks-<canonicalProjectId>.ttl` dari semua anggota proyek.
  - Ketika penerima tugas menekan tombol **"Selesaikan Tugas"**:
    1. Aplikasi membuka modal/form cepat **Catat Kontribusi** yang sudah terisi otomatis (`title`, `description`, `projectUri` dari tugas), plus opsi langsung melampirkan bukti.
    2. Kontribusi disimpan di Pod penerima tugas (`schema:CreativeWork`), otomatis masuk ke `feed-<canonicalProjectId>.ttl` dengan link `schema:isBasedOn` / `schema:about` ke URI tugas (`schema:Action`) sehingga semua rekan (termasuk pemberi tugas) otomatis melihat bahwa tugas sudah selesai + bukti + tombol 1-klik **Konfirmasi Rekan**!
    3. Jika pemberi tugas membuka proyek, pemberi tugas juga bisa klik **"Tandai Selesai & Konfirmasi"** pada tugas buatannya (`schema:actionStatus` → `CompletedActionStatus` + `schema:result` → URI kontribusi penerima).
- **File Baru:** `src/services/taskService.ts`, `src/components/ui/ProjectTasksPanel.tsx`, tambah konstanta `Action`, `PotentialActionStatus`, `ActiveActionStatus`, `CompletedActionStatus`, `actionStatus`, `agent`, `participant`, `object`, `result`, `startTime`, `endTime` di `src/lib/vocab.ts`.
- **Rekomendasi PIC:** **Dhimas** (service RDF & Solid ACL) + **Faris** (UI panel tugas & modal *"Selesaikan Tugas → Kontribusi"*).

---

#### F2. Edit Proyek & Edit Kontribusi Inline + Riwayat Perubahan
- **Tujuan:** Saat ini pengguna baru bisa *create* dan *delete/archive*, belum ada tombol **Edit** di `ProjectDetailPage` & `ContributionDetailPage` (padahal `updateProject()` dan `updateContribution()` sudah siap di service!).
- **Detail:**
  - Tambah tombol **Edit Proyek** & **Edit Kontribusi** (menggunakan `updateProject` & `updateContribution` yang sudah memakai `saveOrUpdateDatasetAt`).
  - Saat kontribusi yang sudah memiliki attestasi diedit secara material, tampilkan peringatan jujur bahwa `dateModified` akan diperbarui sehingga status *"Kontribusi diperbarui setelah konfirmasi diberikan"* akan aktif demi integritas catatan.
- **Rekomendasi PIC:** **Faris**.

---

#### F3. Halaman Inbox Permintaan & Aktivitas Tim (`/requests`)
- **Tujuan:** Sesuai `TRACE.md` Section 16 & `design (1).md` Section 8.1, sediakan 1 halaman terpusat **Permintaan (`/requests`)** agar pengguna tidak harus bergantung pada copy-paste link manual:
  1. **Tugas yang Diberikan ke Kamu** (dikumpulkan dari `tasks-<id>.ttl` seluruh proyek yang kamu ikuti).
  2. **Kontribusi Rekan yang Belum Kamu Konfirmasi** (dikumpulkan dari `feed-<id>.ttl` rekan di semua proyek aktif, dengan tombol langsung **Tinjau & Konfirmasi**).
  3. **Konfirmasi yang Sudah Kamu Terima / Berikan** (riwayat `schema:Review`).
- **Rekomendasi PIC:** **Dhimas**.

---

### Prioritas 2 (Memaksimalkan Nilai Portofolio, Bukti & Kredibilitas)

#### F4. Ekspor Portofolio & CV ke PDF (Print-Ready)
- **Tujuan:** Mahasiswa sering perlu melampirkan bukti pengalaman dalam bentuk **PDF** untuk lamaran beasiswa, magang, atau laporan mata kuliah.
- **Detail:**
  - Tambah tombol **"Cetak / Simpan PDF"** di `PortfolioPage` dan `PublicPortfolioPage` dengan CSS `@media print` yang rapi (layout CV profesional: profil, ringkasan proyek, kontribusi per proyek, daftar bukti dengan URL jelas, status konfirmasi rekan, dan tautan sumber Solid Pod).
- **Rekomendasi PIC:** **Faris**.

---

#### F5. Preview Bukti Inline & Integritas File (`schema:contentSize` + `schema:sha256`)
- **Tujuan:** Memperkuat kredibilitas bukti file yang diunggah ke Solid Pod.
- **Detail:**
  - Saat mengunggah file di `evidenceService.ts`, hitung hash SHA-256 di browser (`crypto.subtle.digest('SHA-256', buffer)`) dan simpan menggunakan properti resmi `schema:MediaObject`:
    - `schema:contentSize` (contoh `"1.4 MB"`)
    - `schema:sha256` (hex hash 64 karakter)
  - Tambah modal preview langsung di browser untuk gambar (`image/*`) dan PDF (`application/pdf`) menggunakan blob URL dari `session.fetch` (tidak perlu selalu mengunduh file dulu).
- **Rekomendasi PIC:** **Dhimas** (SHA-256 & RDF mapper) + **Faris** (Modal preview).

---

#### F6. Template Cepat Kontribusi (< 1 Menit Logging)
- **Tujuan:** Sesuai `TRACE.md` Section 2.4 & 11.3 — mengatasi hambatan mahasiswa malas mencatat karena terlalu banyak kolom.
- **Detail:**
  - Sediakan chip template cepat di atas form **Catat Kontribusi** (mis. *Panitia Acara*, *Tugas Kelompok*, *Pengembangan Fitur*, *Riset/Survei*, *Magang*) yang mengisi otomatis kategori & contoh struktur deskripsi konkret.
- **Rekomendasi PIC:** **Faris**.

---

### Prioritas 3 (Tata Kelola Privasi, Profil & Interoperabilitas Solid)

#### F7. Dashboard Audit Akses & Privasi di Settings (`/settings`)
- **Tujuan:** Memenuhi `TRACE.md` Section 17.9 & `design (1).md` Section 10.10 — pengguna dapat melihat **daftar lengkap semua resource** (Proyek, Kontribusi, Bukti, Portofolio) yang saat ini terbuka secara **Publik** atau dibagikan ke **WebID tertentu**, lengkap dengan tombol **Cabut Akses** satu klik.
- **Rekomendasi PIC:** **Dhimas**.

---

#### F8. Profil WebID & Avatar Pengguna (`schema:image` / `foaf:img`) + Pengantar Portofolio
- **Tujuan:** Menampilkan nama lengkap dan foto profil asli dari Solid WebID pengguna (`foaf:img` / `vcard:hasPhoto` / `schema:image`), serta memungkinkan pengguna mengatur bio singkat untuk halaman portofolio publiknya.
- **Rekomendasi PIC:** **Faris**.

---

#### F9. Standalone Solid Resource & Schema.org Inspector (`/inspect`)
- **Tujuan:** Memperkuat nilai demonstrasi interoperabilitas Solid pada presentasi PBSE (`TRACE.md` Section 14.4 poin 5): halaman ringan tempat dosen/penguji dapat menempel **sembarang URI `.ttl` publik dari Pod mana pun** untuk melihat:
  1. Raw RDF Turtle asli dari Solid Pod (`solidDatasetAsTurtle`).
  2. Hasil konversi JSON-LD `https://schema.org`.
  3. Rendering visual kartu kontribusi/proyek/portofolio secara otomatis.
- **Rekomendasi PIC:** **Dhimas**.

---

#### F10. Refleksi Pembelajaran & Tag Keahlian pada Kontribusi
- **Tujuan:** Memenuhi `TRACE.md` Section 7.3 (*Reflection / learning* untuk persiapan wawancara magang/beasiswa).
- **100% Pemetaan `https://schema.org/`:**
  - Tag keahlian tambahan: multi-nilai `schema:keywords` pada `schema:CreativeWork`.
  - Catatan refleksi pribadi (privat): `schema:text` atau `schema:disambiguatingDescription` pada `schema:CreativeWork`.
- **Rekomendasi PIC:** **Faris**.

---

## 8. Ringkasan Checklist Pembagian Kerja Cepat (Dhimas & Faris)

| Area | Pemilik Utama | Pendukung |
|---|---|---|
| Solid Auth, ACL, Pod Services, Schema.org RDF Mappers & Unit Tests | **Dhimas** | Faris (review) |
| Fitur F1 (Backend RDF `taskService.ts`), F3 (`/requests`), F5 (SHA-256), F7 (Audit ACL), F9 (`/inspect`) | **Dhimas** | Faris |
| Design System (`design (1).md`), UI Komponen, Responsif Mobile & Aksesibilitas | **Faris** | Dhimas (review) |
| Fitur F1 (UI Tugas & Tombol Selesaikan), F2 (Edit Inline), F4 (PDF/Print), F5 (Preview Modal), F6 (Templates), F8 (Profil/Avatar), F10 (Refleksi) | **Faris** | Dhimas |
| Pengujian 2-Pod End-to-End & Skenario Demo PBSE | **Berdua (Pair)** | — |

> **Aturan Emas Tim:** Baik Dhimas maupun Faris **harus sama-sama memahami dan mampu menjelaskan** saat presentasi PBSE: (1) kenapa data disimpan di Solid Pod, (2) bagaimana Solid-OIDC bekerja, (3) bagaimana resource RDF `https://schema.org/` dibuat/dibaca, (4) bagaimana ACL per-resource diberikan dan dicabut, serta (5) batas verifikasi dari Peer Attestation.
