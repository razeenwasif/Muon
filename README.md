# Vector

Vector is a local-first, keyboard-first project and issue tracker built with Next.js 16, React 19, Prisma 7, SQLite, and Tailwind CSS. It runs entirely on your machine — your data stays in a local SQLite file.

There is also a standalone Windows desktop build — a single installer with no Node.js or Docker required, pinnable to the taskbar. See [DESKTOP.md](DESKTOP.md).

## Getting Started

Install dependencies, set up the database (generate client, apply migrations, seed demo data), then start the server:

```bash
npm install
npm run setup
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

Seeded demo users can sign in with:

- `alice@vector.local`
- `bob@vector.local`
- `charlie@vector.local`

The seeded demo password is `vector-demo`.

## Architecture

- `src/app/page.tsx` is the dashboard composition root: it wires the hooks below together and renders.
- `src/app/_hooks/**` contains one hook per dashboard concern: auth session, workspace reference data, the issue list (filters/search/pagination), issue mutations, git sync, backup export, and keyboard shortcuts.
- `src/app/_components/**` contains the dashboard sidebar, issue workspace, detail drawer, modals, and shared badge/options UI.
- `src/app/globals.css` defines the design-token system (surfaces, hairlines, ink scale, phosphor accent, status hues) via Tailwind's `@theme`; components style themselves exclusively through these tokens.
- `src/app/api/**/route.ts` contains App Router route handlers.
- `src/lib/api-route.ts` provides the shared route-handler plumbing: the `{ error }` JSON envelope, and guards for auth, CSRF, and validation.
- `src/lib/issue-queries.ts` holds the shared issue include shape and in-transaction issue-id generation.
- `src/lib/vector-domain.ts` centralizes shared issue types, constants, and request validation.
- `src/lib/auth.ts` verifies credentials and manages the signed httpOnly session cookie used by protected routes.
- `src/lib/db.ts` initializes Prisma with the better-sqlite3 adapter.
- `prisma/schema.prisma` defines users, projects, issues, and activity logs.

## Scripts

- `npm run setup` prepares a fresh checkout: Prisma client, migrations, demo seed.
- `npm run dev` starts the development server.
- `npm run build` creates a production build.
- `npm run start` serves the production build.
- `npm run start:standalone` serves the standalone build output.
- `npm run lint` runs ESLint.
- `npm run test` runs unit tests with Node's built-in test runner.
- `npm run ci` runs Prisma generation, lint, tests, and production build.
- `npm run deploy:check` runs the deploy verification suite.
- `npm run desktop` runs the Electron desktop app against the current build.
- `npm run desktop:build:win` builds the standalone Windows installer (see [DESKTOP.md](DESKTOP.md)).
- `npm run docker:build` builds the production container image.
- `npm run db:generate` regenerates the Prisma client.
- `npm run db:deploy` applies production migrations.
- `npm run db:migrate` applies Prisma migrations locally.
- `npm run db:backup` creates a SQLite backup file and applies retention pruning.
- `npm run db:restore -- <backup-file.db>` restores a SQLite backup file after validating it.
- `npm run db:seed` resets and seeds the SQLite database.

## API Surface

State-changing API calls require same-origin requests and the `x-vector-action` header. Use `x-vector-action: mutation` for normal mutations and `x-vector-action: git-sync` for local git sync.

`POST /api/issues` and `PUT /api/issues/[id]` accept an optional `dueDate` (any parseable date string, normalized to ISO-8601; `null` or `""` clears it). Issue responses include `dueDate` and `comments`.

`GET /api/issues` supports `overdueOnly=true` (past-due issues that are not DONE/CANCELED) and `dueBefore=<date>`; the UI's "Due soon" filter combines `dueBefore` (7 days out) with `activeOnly`. `POST /api/issues/[id]/comments` adds an authenticated comment (`{ "body": "..." }`, max 4000 chars) and logs an activity. Comment authors can update or remove their own comments via `PUT`/`DELETE /api/issues/[id]/comments/[commentId]`; edits set an `editedAt` marker and deletions are logged to the activity feed. `GET /api/stats` returns issue totals, per-status/per-priority counts, the overdue count, and activity volume for the past 7 days; the sidebar Insights card expands into a stats panel with status and priority distributions.

Saved filter views are stored client-side in `localStorage` — they are per-browser, in keeping with Vector being local-first.

- `GET /api/issues?projectId=&status=&priority=&query=&assigneeId=&activeOnly=&overdueOnly=&dueBefore=&page=&pageSize=`
- `POST /api/issues`
- `PUT /api/issues/[id]`
- `DELETE /api/issues/[id]`
- `POST /api/issues/[id]/comments`
- `PUT /api/issues/[id]/comments/[commentId]`
- `DELETE /api/issues/[id]/comments/[commentId]`
- `GET /api/projects`
- `GET /api/stats`
- `GET /api/users`
- `GET /api/auth/session`
- `POST /api/auth/session`
- `DELETE /api/auth/session`
- `POST /api/git`
- `GET /api/backup`
- `POST /api/backup`
- `GET /api/health`

## Deployment

Vector is local-first: run it directly with Node or via Docker on a machine you control (see `DEPLOYMENT.md`). It requires a Node.js runtime because it uses route handlers and Prisma; static export hosting is not supported, and cloud hosting is intentionally not a target.

Set `VECTOR_AUTH_SECRET` in production so session cookies can be signed. Without it, sign-in requests fail in production.

Set `VECTOR_BACKUP_DIR` to a persistent path for SQLite backup snapshots. In Docker, this defaults to `/data/backups` inside the same persistent `vector-data` volume as the database. `VECTOR_BACKUP_RETENTION_DAYS` and `VECTOR_BACKUP_MAX_FILES` default to `30`.

`POST /api/git` is disabled in production unless `VECTOR_ENABLE_GIT_SYNC=true` is set. Only enable it in trusted environments where the server is allowed to inspect the local repository.

Cookie-authenticated mutations are protected with same-origin checks and a required `x-vector-action` confirmation header to reduce CSRF exposure.

Vector sends security headers through `next.config.ts`, including CSP, frame denial, referrer policy, permissions policy, and `no-store` for API responses. Enable `VECTOR_ENABLE_HSTS=true` only after the public deployment is HTTPS-only.

For a container deploy:

```bash
cp .env.example .env
VECTOR_AUTH_SECRET="replace-with-a-long-random-secret" docker compose up --build
```

The container listens on port `3000`, stores SQLite data in the `vector-data` volume, runs `prisma migrate deploy` before startup, and exposes `/api/health` for health checks.

Operational SQLite backups:

```bash
npm run db:backup
npm run db:backup -- --retention-days 14 --max-files 20
npm run db:restore -- ./backups/vector-sqlite-example.db
```

Stop the running server before restoring a SQLite backup. The restore script validates the backup database and writes a safety copy of the current database before replacing it.

For off-site recovery, schedule `npm run db:backup` from the host and copy the generated `.db` file from `VECTOR_BACKUP_DIR` to object storage or another backup target managed by the production platform.

## Test Coverage

The current test suite covers shared request validation, password verification, request security checks, issue update activity planning, issue-list query parsing (including due-date filters), due-date validation and overdue detection, comment validation, stats tallying, saved-view parsing, database bootstrap, backup retention, and keyboard shortcut/focus helpers.
