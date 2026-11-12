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

## 🔗 Solid Pod Setup

TRACE uses the [Solid Protocol](https://solidproject.org) to store your data. Here's how it works:

1. **Create a Pod** at a provider of your choice (e.g., [solidcommunity.net](https://solidcommunity.net/register))
2. **Connect your Pod** in TRACE via the Settings page — you'll be redirected to your provider to log in
3. **TRACE initializes** a `/trace/` container on your Pod with sub-containers for projects, contributions, evidence, and attestations
4. **All reads/writes** go directly from your browser to your Pod — TRACE has no backend server

Your data is stored at:
```
<your-pod>/trace/
  projects/
  contributions/
  evidence/
  attestations/
```

---

## 🗺️ MVP Features (Planned)

- [x] Project scaffold & design system
- [x] Solid Pod authentication (login / logout / session restore)
- [ ] Create & manage Projects
- [ ] Log Contributions with metadata
- [ ] Attach Evidence (URLs & Pod resources)
- [ ] Request & receive Attestations
- [ ] Public Portfolio page (shareable link)
- [ ] Visibility controls per contribution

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
