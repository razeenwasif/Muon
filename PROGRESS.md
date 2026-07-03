# Progress Tracking: Vector

Vector is a server-backed, keyboard-first project and bug tracker built in React (Next.js), SQLite (via Prisma 7 & better-sqlite3), and Tailwind CSS. It supports custom key bindings, inline detail editing, and a server-side local Git synchronization endpoint for trusted environments.

## Status: Server-backed foundation in progress

### Done
- **Project Structure**: Setup Next.js 16 (React 19) in `/home/amaterasu/Vector` using TypeScript, Tailwind CSS v4, and ESLint.
- **Database & Prisma 7 Integration**:
  - Implemented schema with `User`, `Project`, `Issue`, and `Activity` models.
  - Installed and configured `@prisma/adapter-better-sqlite3` and `better-sqlite3` to support Prisma 7's Rust-free WASM query engine driver requirements.
  - Maintained connection singleton at `src/lib/db.ts` to prevent connection leaks.
  - Executed database migrations generating SQLite tables.
- **Data Seeding**:
  - Authored `prisma/seed.js` with `dotenv` configuration.
  - Seeded 3 credential-backed team members (Alice, Bob, Charlie), 3 projects (Vector, Kata, Onyx), and 5 realistic issues with initial status logs.
- **Backend API Routes**:
  - `GET/POST /api/issues`: Query issues with server-side keyword/project/status/priority/assignee filters, pagination metadata, and auto-increment new issue IDs (e.g. `VEC-4`).
  - `PUT/DELETE /api/issues/[id]`: Modify fields and delete issues. Updates automatically log granular history activities (e.g. "Status changed from TODO to IN_PROGRESS").
  - `GET /api/projects`: Fetches project details with nested status counts.
  - `GET /api/users`: Returns team members list.
  - `GET /api/health`: Verifies database availability for deployment health checks.
- **Session Auth**:
  - `GET/POST/DELETE /api/auth/session` reads, sets, and clears the current user session.
  - `POST /api/auth/session` verifies email/password credentials before issuing a session.
  - Sessions are stored in signed httpOnly cookies via `src/lib/auth.ts`.
  - Issue mutations, backup export, and git sync require a valid session.
  - Public user response shapes intentionally omit password hashes and salts.
- **API Security**:
  - Centralized same-origin mutation checks in `src/lib/request-security.ts`.
  - State-changing route handlers require `x-vector-action: mutation`; git sync requires `x-vector-action: git-sync`.
  - The browser API helper automatically adds the normal mutation confirmation header.
- **Local Git Integration (`/api/git`)**:
  - Inspects local branch names (`git branch`) and recent commit logs (`git log`).
  - Auto-transitions issues matching `([A-Z]+-[0-9]+)` patterns to `IN_PROGRESS` (when matching `feature/*` branch checkout) or `DONE` (when matching commit triggers like `fix`, `close`, or `done`).
  - Bounded with git command timeouts/output limits, same-origin checks, and production opt-in via `VECTOR_ENABLE_GIT_SYNC=true`.
- **Backup Export**:
  - `GET /api/backup` exports the current database as versioned JSON.
  - `POST /api/backup` creates an authenticated SQLite snapshot on the server in `VECTOR_BACKUP_DIR`.
  - Added `npm run db:backup` and `npm run db:restore -- <backup-file.db>` for host-level backup and recovery workflows.
  - Added configurable backup retention through `VECTOR_BACKUP_RETENTION_DAYS`, `VECTOR_BACKUP_MAX_FILES`, CLI flags, and automatic pruning.
  - The dashboard includes an Export Backup action.
- **Premium Dark-Slate UI**:
  - Customized `src/app/globals.css` with thin scrollbars, system font stack, and dark UI tokens.
  - Implemented the client dashboard at `src/app/page.tsx` utilizing inline edits (title/description), dropdown overrides, and interactive SVG indicators.
  - Split the dashboard shell into focused components under `src/app/_components/` for the sidebar, issue workspace, detail drawer, create modal, shortcut modal, and git sync panel.
  - Moved issue search/filter result loading from in-memory client filtering to query-backed API requests with page metadata and Prev/Next controls.
  - Added responsive behavior for smaller screens with stacked navigation, scrollable filters, viewport-safe modals, and a mobile details overlay.
- **Keyboard Shortcut System**:
  - `j` / `↓` and `k` / `↑` to move active issue selection.
  - `Enter` / `o` to open selection in the details panel.
  - `Esc` / `Backspace` to dismiss panels/modals.
  - `/` to focus search bar.
  - `c` / `n` to trigger Create Issue modal.
  - `s` followed by letter (`b` backlog, `t` todo, `i` in progress, `d` done, `c` canceled) to toggle status.
  - `p` followed by letter (`u` urgent, `h` high, `m` medium, `l` low, `n` none) to toggle priority.
  - Keybinds automatically suspend while typing in inputs.
- **Automated Tests**:
  - Domain validation tests cover create/update/login payloads and issue-list query parsing.
  - Credential tests cover password hashing/verification behavior.
  - Request security tests cover same-origin and mutation confirmation header checks.
  - Issue mutation tests cover generated update plans and activity log messages.
  - Keyboard helper tests cover focus clamping and shortcut mapping.
- **Deployment Configuration**:
  - Configured Next.js standalone output and deployment IDs for Node/container hosting.
  - Added global security headers, API `no-store` headers, and opt-in HSTS through `VECTOR_ENABLE_HSTS`.
  - Added Dockerfile, Docker Compose, `.dockerignore`, `.env.example`, deploy scripts, and health checks.
  - Configured persistent Docker backup storage at `/data/backups`.
  - Removed stale Firebase static hosting config because static export no longer applies.
- **Verification**:
  - `npm run db:generate`, `npm run lint`, `npm run test`, `npx prisma validate`, `npx prisma migrate deploy`, `npm run build`, and `npm run docker:build` have passed.
  - Local sandboxed builds can fail because Turbopack needs to create/bind a local process/port; the production build passes when run outside that sandbox restriction.

### Current Focus
- Choose the production host and configure managed secrets, persistent volume, scheduled backup job, off-site storage target, and platform rate limits.
