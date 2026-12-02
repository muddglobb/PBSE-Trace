<div align="center">

<img src="public/favicon.svg" alt="TRACE Logo" width="72" height="72" />

# TRACE — Your Contributions, Documented.

**Document every contribution you make. Keep the proof. Own your data.**

[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3.4-38BDF8?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Solid](https://img.shields.io/badge/Solid%20Project-Pod%20Based-7C4DFF?style=flat-square)](https://solidproject.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

</div>

---

## About

**TRACE** is a decentralized web application that helps individuals document, evidence, and share their real contributions across projects — stored entirely on their own [Solid Pod](https://solidproject.org), not on a central server.

> *Your work should not disappear when a project ends.*

Whether you contributed to a research paper, built features for an open-source project, or coordinated logistics for an event — TRACE gives you a structured, verifiable record that belongs to **you**.

## 📸 Screenshots

> Coming soon — the app is currently in active development.

---

## ✨ Features

| Feature | Description |
|---|---|
| 📝 **Record** | Log contributions with structured metadata: role, category, dates, and description |
| 🗂️ **Evidence** | Attach proof — links to repos, documents, Figma files, screenshots, or Pod resources |
| ✅ **Attestation** | Invite collaborators to confirm your contributions from their own Pod |
| 🌐 **Portfolio** | Publish a shareable, link-based portfolio of your public contributions |
| 🔒 **Solid Pod** | All data lives on your personal Solid Pod — zero lock-in, full data sovereignty |
| 🎛️ **Visibility Controls** | Control per-contribution: private, collaborator-only, shared link, or fully public |

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 18 + TypeScript |
| Build Tool | Vite 5 |
| Styling | Tailwind CSS 3 |
| Routing | React Router 6 |
| Solid Integration | @inrupt/solid-client + @inrupt/solid-client-authn-browser |
| Icons | Lucide React |
| Class Utilities | clsx + tailwind-merge |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18+ and **npm** 9+
- A Solid Pod account (e.g., [solidcommunity.net](https://solidcommunity.net/register), [solidweb.org](https://solidweb.org))

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/PBSE-Trace.git
cd PBSE-Trace

# Install dependencies
npm install
```

### Setup Environment

```bash
# Copy the example env file
cp .env.example .env
```

Edit `.env` and set your Solid Identity Provider:

```env
VITE_SOLID_IDP=https://solidcommunity.net
```

### Development

```bash
npm run dev
```

The app will be available at [http://localhost:5173](http://localhost:5173).

### Build for Production

```bash
npm run build
npm run preview
```

---

## 📂 Project Structure

```
PBSE-Trace/
├── public/
│   └── favicon.svg             # SVG favicon
├── src/
│   ├── assets/                 # Static assets
│   ├── components/
│   │   ├── ui/                 # Reusable UI primitives
│   │   └── layout/             # Page layout components
│   ├── contexts/
│   │   └── AuthContext.tsx     # Solid auth context & provider
│   ├── hooks/
│   │   └── useSolidAuth.ts     # Custom Solid auth hook
│   ├── lib/
│   │   ├── solid.ts            # Solid Pod helpers & container init
│   │   └── utils.ts            # cn(), formatDate(), generateId()
│   ├── pages/                  # Route-level page components
│   │   ├── LandingPage.tsx
│   │   ├── DashboardPage.tsx
│   │   ├── ProjectsPage.tsx
│   │   ├── ContributionsPage.tsx
│   │   ├── PortfolioPage.tsx
│   │   └── SettingsPage.tsx
│   ├── types/
│   │   └── index.ts            # TypeScript interfaces & types
│   ├── App.tsx                 # Router + provider setup
│   ├── main.tsx                # React entry point
│   └── index.css               # Tailwind + CSS design tokens
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── vite.config.ts
```

---

## 🔗 Solid Pod & Schema.org Architecture

TRACE uses the [Solid Protocol](https://solidproject.org) with **100% standard [`https://schema.org/`](https://schema.org/) RDF Turtle** resources (1 `.ttl` file per entity for granular WAC/ACP access control):

1. **Create a Pod** at a provider of your choice (e.g., [solidcommunity.net](https://solidcommunity.net/register), [solidweb.org](https://solidweb.org)) or run a local Community Solid Server for testing:
   ```bash
   npx @solid/community-server -p 3000
   ```
2. **Connect your Pod** in TRACE via `/settings` — TRACE discovers your Pod root (`pim:storage`), reads your WebID profile name, and initializes `/trace/` containers (+ best-effort `solid:privateTypeIndex` registration).
3. **All reads/writes & ACLs** run directly from your browser to your Solid Pod — TRACE has no backend server.

Your data is stored as 100% Schema.org RDF Turtle at:
```text
<your-pod>/trace/
  projects/<id>.ttl          # schema:Project + schema:OrganizationRole + schema:DigitalDocument
  contributions/<id>.ttl     # schema:CreativeWork
  evidence/<id>.ttl          # schema:MediaObject (files) | schema:DigitalDocument (links)
  evidence/files/<id>-<name> # Uploaded binary evidence files
  attestations/<id>.ttl      # schema:Review + schema:Rating (written on attester's own Pod)
  portfolios/<id>.ttl        # schema:Collection (shareable via /view?uri=...)
```

---

## 🗺️ MVP Features

- [x] Project scaffold, design system & AppShell navigation
- [x] Solid Pod authentication, `pim:storage` Pod discovery, profile read & Type Index registration
- [x] 100% `https://schema.org/` RDF Turtle serialization and per-record JSON-LD preview
- [x] Create, view, archive & manage Projects (`schema:Project`)
- [x] Log & manage Contributions (`schema:CreativeWork`)
- [x] Attach Evidence — external URLs (`schema:DigitalDocument`) & Pod file uploads (`schema:MediaObject`)
- [x] Cross-Pod Peer Attestation — attester-owned `schema:Review` + granular collaborator ACL grant/revoke
- [x] Curated Portfolio builder (`schema:Collection`) + Public Read-Only Viewer (`/view?uri=...`)
- [x] Granular per-resource Solid ACL visibility controls (`universalAccess`)

---

## 👥 Team

| Name | Role |
|---|---|
| **Dhimas Putra Sulistio** | Developer |
| **Maulana Faris Al Ghifari** | Developer |

**Mata Kuliah:** Platform Based Software Engineering
**Semester:** 5

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
