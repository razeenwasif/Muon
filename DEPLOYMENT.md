# Vector Deployment Notes

Vector is now configured as a server-backed Next.js app.

- `next.config.ts` no longer uses `output: "export"`.
- `next.config.ts` uses `output: "standalone"` for Node/container deployment.
- `DEPLOYMENT_VERSION` is wired into `deploymentId` for rolling-deploy version skew protection.
- Route handlers live under `src/app/api/**/route.ts` and require a Node.js runtime.
- Prisma uses SQLite locally through `@prisma/adapter-better-sqlite3`.
- `VECTOR_AUTH_SECRET` must be set in production so session cookies can be signed.
- Standard Firebase Hosting of the `out/` directory is no longer a valid deployment target, and the stale Firebase static hosting config has been removed.
- Use Docker, a VM, Vercel, Firebase App Hosting, or another Node.js-capable target.
- `GET /api/backup` exports a read-only JSON backup of users, projects, issues, and activities.
- `POST /api/backup` creates an authenticated SQLite snapshot on the server in `VECTOR_BACKUP_DIR`.
- `GET /api/health` checks database availability and returns `503` if the database cannot be reached.
- `POST /api/git` is intended for trusted local/dev use because it inspects the server-side git repository.
- In production, `POST /api/git` requires `VECTOR_ENABLE_GIT_SYNC=true` and same-origin requests.
- State-changing API calls require same-origin requests and an `x-vector-action` confirmation header.
- Create/update/delete issue routes, backup export, and git sync require a valid user session.

## Required Environment

- `DATABASE_URL`: SQLite file URL, for example `file:/data/vector.db` in Docker.
- `VECTOR_BACKUP_DIR`: persistent directory for SQLite backup files, for example `/data/backups` in Docker.
- `VECTOR_BACKUP_RETENTION_DAYS`: backup age retention window, defaults to `30`.
- `VECTOR_BACKUP_MAX_FILES`: backup count retention cap, defaults to `30`.
- `VECTOR_AUTH_SECRET`: long random secret used to sign httpOnly session cookies.
- `VECTOR_ENABLE_GIT_SYNC`: optional, defaults to disabled in production unless set to `true`.
- `VECTOR_ENABLE_HSTS`: optional, set to `true` only after the public deployment is HTTPS-only.
- `DEPLOYMENT_VERSION`: optional deployment ID used by Next.js during rolling deploys.
- `VECTOR_BOOTSTRAP_DB`: optional, set to `true` on ephemeral-filesystem hosts to create the SQLite schema from the checked-in migrations at server start. Refuses to touch a database that already has tables.
- `VECTOR_SEED_DEMO`: optional, set to `true` together with `VECTOR_BOOTSTRAP_DB` to seed demo users/projects/issues into an empty database at server start. Demo credentials are public — never enable on a real install.

## API Security

Vector uses httpOnly session cookies. To reduce CSRF exposure, state-changing route handlers reject cross-origin requests and require an explicit confirmation header:

```bash
x-vector-action: mutation
```

`POST /api/git` uses the stricter action value:

```bash
x-vector-action: git-sync
```

The browser client sets these headers automatically. External scripts that call mutation endpoints must set the matching header and send requests from the same origin or trusted host context.

## Edge and Proxy Security

Vector sets conservative response security headers from `next.config.ts`:

- `Content-Security-Policy`
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy`
- `Cross-Origin-Opener-Policy`
- `Cross-Origin-Resource-Policy`
- `Cache-Control: no-store` on `/api/**`

Run Vector behind a reverse proxy or platform edge layer in production. Configure the edge layer to enforce HTTPS, request body limits, rate limits on auth and mutation endpoints, slow-client protection, and log redaction for cookies and backup paths.

Set `VECTOR_ENABLE_HSTS=true` only when the public hostname is HTTPS-only and subdomains are ready for HSTS. Leave it disabled for local Docker and HTTP smoke tests.

## Docker

Build and run locally:

```bash
VECTOR_AUTH_SECRET="replace-with-a-long-random-secret" docker compose up --build
```

The Docker image:

- builds Next.js standalone output;
- copies `public` and `.next/static` into the standalone runtime;
- persists SQLite data in `/data`;
- stores SQLite backup snapshots in `/data/backups`;
- prunes SQLite backup snapshots using `VECTOR_BACKUP_RETENTION_DAYS` and `VECTOR_BACKUP_MAX_FILES`;
- runs `prisma migrate deploy` before starting `server.js`;
- exposes port `3000`;
- health-checks `http://127.0.0.1:3000/api/health`.

## Firebase App Hosting (demo deployment)

The repo ships `apphosting.yaml` configured for a **demo** deployment on the
`vector-amaterasu` Firebase project: SQLite lives at `file:/tmp/vector.db` on
the instance's ephemeral filesystem, so `src/instrumentation.ts` bootstraps the
schema from `prisma/migrations/**` and reseeds demo data on every instance
start (`VECTOR_BOOTSTRAP_DB=true`, `VECTOR_SEED_DEMO=true`). Data does not
survive restarts or rollouts — use the Docker deployment for persistent
installs.

Requirements and one-time setup:

1. The Firebase project must be on the **Blaze** plan (App Hosting requirement).
2. Create the session-cookie secret and grant the backend access to it:

   ```bash
   firebase apphosting:secrets:set vector-auth-secret --project vector-amaterasu
   ```

3. Create the backend (pick a region, connect the GitHub repo when prompted):

   ```bash
   firebase apphosting:backends:create --project vector-amaterasu
   ```

Rollouts then happen on push to the connected branch, or on demand with:

```bash
firebase deploy --only apphosting --project vector-amaterasu
```

`maxInstances` is pinned to `1` in `apphosting.yaml` because SQLite is
per-instance state; do not raise it.

## Manual Node Host

```bash
npm ci
npm run db:generate
npm run deploy:check
npm run db:deploy
NODE_ENV=production npm run start
```

Set `PORT` outside `.env` if the host needs a non-default port.

## Backups and Restore

The dashboard JSON export is intentionally sanitized and omits password hashes. Use SQLite backups for production recovery.

Create a local or host-level SQLite backup:

```bash
npm run db:backup
```

Choose an explicit target directory when needed:

```bash
npm run db:backup -- --dir /data/backups
```

Override retention for a single run:

```bash
npm run db:backup -- --retention-days 14 --max-files 20
```

Disable pruning for a one-off archival snapshot:

```bash
npm run db:backup -- --no-prune --output /data/backups/vector-sqlite-archive.db
```

Restore from a backup while the server is stopped:

```bash
npm run db:restore -- /data/backups/vector-sqlite-example.db
```

The restore script validates SQLite integrity and the expected Vector tables before replacing the target database. If a database already exists at `DATABASE_URL`, the script first writes a `.pre-restore-*.bak` safety copy next to it.

For Docker, the app uses `DATABASE_URL=file:/data/vector.db` and `VECTOR_BACKUP_DIR=/data/backups`; both live inside the `vector-data` volume.

Schedule backups outside the Next.js process with cron, a systemd timer, Kubernetes CronJob, or a platform scheduled job. A typical host flow is:

```bash
npm run db:backup -- --dir "$VECTOR_BACKUP_DIR"
# Then copy the newest vector-sqlite-*.db file to S3, R2, Backblaze, rsync, or the host provider's backup target.
```

Keep the local retention window short enough for disk safety, and set a separate off-site retention policy in the storage provider.
