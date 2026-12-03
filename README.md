<div align="center">

<img src="desktop/build/icon.png" width="96" alt="Muon icon" />

# Muon

**A local-first, keyboard-first project & issue tracker — built with Next.js 16, React 19, Prisma 7, SQLite, Tailwind CSS, and a standalone Windows desktop installer.**

[![Next.js 16](https://img.shields.io/badge/Web-Next.js_16_%2B_React_19-000000?style=flat-square&logo=nextdotjs&logoColor=white)](package.json)
[![SQLite + Prisma](https://img.shields.io/badge/Storage-Prisma_7_%2B_SQLite-7A89FF?style=flat-square&logo=sqlite&logoColor=white)](#architecture--security)
[![Windows Desktop](https://img.shields.io/badge/Desktop-Standalone_Windows_App-0078D4?style=flat-square&logo=windows&logoColor=white)](DESKTOP.md)
[![Local-First](https://img.shields.io/badge/Privacy-100%25_Local--First-34D399?style=flat-square)](DEPLOYMENT.md)

[Why Muon](#why-muon) · [Architecture & Security](#architecture--security) · [Comparison](#how-muon-compares) · [Workspace & API](#workspace-views--api) · [Quick Start](#quick-start) · [Scripts](#scripts)

</div>

---

**Muon** is a fast, local-first issue and engineering workspace designed around pitch-black surfaces, `⌘K` keyboard navigation, and zero cloud lock-in. All issues, projects, comments, due dates, saved views, and backups live in a single local SQLite file (`better-sqlite3` + Prisma 7), runnable directly via Node, Docker Compose, or as a standalone Windows desktop installer with no Node.js or Docker required ([`DESKTOP.md`](DESKTOP.md)).

---

## Why Muon

- **True Local-First Ownership:** Every issue, comment, project, and activity log stays in a local SQLite database with built-in atomic backup and retention pruning (`npm run db:backup` / `db:restore`).
- **Keyboard-First Engineering Shell:** Global `⌘K` command menu, page-scoped `useKeymap` hotkeys, instant views across Issues (`/`), Kanban Board (`/board`), Needs You Inbox (`/inbox`), plus workspace routes for Sessions (`/sessions`), Plans (`/plans`), Pulls (`/pulls`), and CI Runs (`/runs`).
- **Standalone Windows Desktop Build:** Packages into a single taskbar-pinnable Windows installer (`npm run desktop:build:win`) with zero Node.js or Docker dependency on the target machine ([`DESKTOP.md`](DESKTOP.md)).
- **Hardened Self-Hosted Web Security:** Signed `httpOnly` session cookies (`VECTOR_AUTH_SECRET`), same-origin + `x-vector-action` CSRF mutation guards, strict CSP/frame-deny/referrer headers in `next.config.ts`, and production-gated git sync (`VECTOR_ENABLE_GIT_SYNC`).

---

## Architecture & Security

| Component | Stack / Mechanism | Details |
| --- | --- | --- |
| **Frontend & Shell** | `Next.js 16` + `React 19` + `Tailwind CSS` | Pitch-black `@theme` tokens, `⌘K` command menu, `useKeymap` hotkeys, shared UI primitives |
| **Persistence** | `Prisma 7` + `SQLite` (`better-sqlite3`) | Local file storage (`prisma/schema.prisma`), `db:backup` retention pruning (30 days / files default) |
| **Desktop Packaging** | Electron standalone Windows app | Single installer with embedded runtime & taskbar pinning ([`DESKTOP.md`](DESKTOP.md)) |
| **Auth & CSRF Guards** | `httpOnly` signed cookies + `x-vector-action` | Same-origin validation + `x-vector-action: mutation \| git-sync` header required on writes |
| **Security Headers & Docker** | CSP, frame-deny, `no-store` APIs | Single-container Docker Compose (`vector-data` volume, `/api/health`) ([`DEPLOYMENT.md`](DEPLOYMENT.md)) |

---

## How Muon Compares

| Capability | **Muon** | Linear | Jira | GitHub Issues | Plane |
| --- | --- | --- | --- | --- | --- |
| **100% Local SQLite File Storage** | Built-in (`better-sqlite3`) | Cloud SaaS | Cloud / heavy enterprise | Cloud SaaS | Docker + Postgres + Redis |
| **Standalone Windows Installer (No Docker/Node)** | `npm run desktop:build:win` | Desktop wrapper (SaaS) | — | — | — |
| **Keyboard-First `⌘K` + `useKeymap` Shell** | Built-in | Native | Partial | Basic | Partial |
| **Built-in SQLite Backup & Restore CLI** | `db:backup` / `db:restore` | Vendor export | Vendor export | API export | DB dump |
| **Baryon / Neutrino Contract Routes** | `/sessions`, `/plans`, `/pulls`, `/runs` | External integrations | External integrations | Native PRs/Actions | — |

---

## Workspace Views & API

### Routes & Views
- **Issues (`/`, `/issues/[id]`):** Filterable issue list with `overdueOnly`, `dueBefore`, and normalized ISO-8601 `dueDate` scheduling, comments, and inline mutations.
- **Kanban Board (`/board`) & Inbox (`/inbox`):** Keyboard-driven status board and "Needs you" triage queue.
- **Agent & Forge Views (`/sessions`, `/plans`, `/pulls`, `/runs`):** Integrated workspace views for Baryon (agent harness) and Neutrino (VCS/CI) — currently backed by placeholder contract shapes in `src/app/_data/baryon-store.ts` as documented in [`docs/baryon-neutrino-spec.md`](docs/baryon-neutrino-spec.md).

### Key API Endpoints
- **Issues & Views:** `GET/POST /api/issues`, `PUT /api/issues/[id]`, `POST /api/git` *(requires `x-vector-action: git-sync` and `VECTOR_ENABLE_GIT_SYNC=true` in production)*.
- **Auth, Backups & Ops:** `GET/POST/DELETE /api/auth/session`, `GET/POST /api/backup`, `GET /api/health`.

---

## Quick Start

### Local Development

```bash
npm install
npm run setup        # generates Prisma client, applies migrations, seeds demo data
npm run dev          # http://localhost:3000
```

Seeded demo accounts (password: `vector-demo`):
- `alice@muon.local`
- `bob@muon.local`
- `charlie@muon.local`

### Docker Compose Deployment

```bash
cp .env.example .env
VECTOR_AUTH_SECRET="replace-with-a-long-random-secret" docker compose up --build
```

Listens on port `3000`, runs `prisma migrate deploy` before startup, persists data in the `vector-data` volume, and exposes `/api/health`. See [`DEPLOYMENT.md`](DEPLOYMENT.md) for reverse-proxy, `VECTOR_ENABLE_HSTS`, and backup volume configuration.

### Operational Backups

```bash
npm run db:backup
npm run db:backup -- --retention-days 14 --max-files 20
npm run db:restore -- ./backups/vector-sqlite-example.db
```

---

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run setup` | Generate Prisma client, apply migrations, and seed demo data |
| `npm run dev` / `npm run build` / `npm run start` | Next.js dev server, production build, and server (`start:standalone` for standalone output) |
| `npm run ci` / `npm run deploy:check` | Prisma generate + ESLint + Node unit tests + production build / deploy checks |
| `npm run desktop` / `npm run desktop:build:win` | Run desktop app or build standalone Windows installer ([`DESKTOP.md`](DESKTOP.md)) |
| `npm run docker:build` | Build the production container image |
| `npm run db:generate` / `db:deploy` / `db:migrate` / `db:seed` | Prisma schema generation, migrations, and database seeding |
