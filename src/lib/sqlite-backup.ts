import { pbkdf2Sync, randomBytes, randomUUID } from "node:crypto";
import { mkdir, readdir, readFile, stat, unlink } from "node:fs/promises";
import path from "node:path";
import type BetterSqlite3 from "better-sqlite3";

type SqliteDriver = typeof BetterSqlite3;

export type SqliteBackupResult = {
  createdAt: string;
  prunedBackups: PrunedBackup[];
  sourcePath: string;
  targetPath: string;
  sizeBytes: number;
};

export type BackupRetentionPolicy = {
  maxFiles: number;
  retentionDays: number;
};

export type PrunedBackup = {
  path: string;
  reason: "age" | "count";
  sizeBytes: number;
};

// Shared with lib/db.ts so the Prisma client and backup tooling agree on the
// SQLite fallback. It lives here (not a separate module) because the test
// harness transpiles this file standalone and cannot resolve "@/" imports.
// prisma/seed.js and scripts/* re-implement it as they are plain CJS scripts.
export const getDatabaseUrl = () =>
  process.env.DATABASE_URL || `file:${path.join(/*turbopackIgnore: true*/ process.cwd(), "dev.db")}`;

const DEFAULT_BACKUP_DIR = () =>
  process.env.VECTOR_BACKUP_DIR || path.join(/*turbopackIgnore: true*/ process.cwd(), "backups");
const DEFAULT_MAX_FILES = 30;
const DEFAULT_RETENTION_DAYS = 30;

export function resolveSqliteFilePath(databaseUrl = getDatabaseUrl()) {
  if (!databaseUrl.startsWith("file:")) {
    throw new Error("Only SQLite file: DATABASE_URL values can be backed up.");
  }

  const withoutProtocol = databaseUrl.slice("file:".length);
  const withoutQuery = withoutProtocol.split("?")[0];

  if (!withoutQuery) {
    throw new Error("DATABASE_URL must include a SQLite file path.");
  }

  if (withoutQuery.startsWith("//")) {
    return decodeURIComponent(new URL(databaseUrl).pathname);
  }

  return path.isAbsolute(withoutQuery)
    ? decodeURIComponent(withoutQuery)
    : path.resolve(/*turbopackIgnore: true*/ process.cwd(), decodeURIComponent(withoutQuery));
}

export function resolveBackupDirectory(backupDir = DEFAULT_BACKUP_DIR()) {
  return path.isAbsolute(backupDir)
    ? backupDir
    : path.resolve(/*turbopackIgnore: true*/ process.cwd(), backupDir);
}

export function createSqliteBackupFileName(now = new Date()) {
  return `vector-sqlite-${now.toISOString().replace(/[:.]/g, "-")}.db`;
}

function parsePositiveInteger(value: string | undefined, fallback: number, name: string) {
  if (value === undefined || value === "") return fallback;

  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`${name} must be a positive integer.`);
  }

  return parsed;
}

export function resolveBackupRetentionPolicy(policy: Partial<BackupRetentionPolicy> = {}) {
  return {
    maxFiles: policy.maxFiles ?? parsePositiveInteger(
      process.env.VECTOR_BACKUP_MAX_FILES,
      DEFAULT_MAX_FILES,
      "VECTOR_BACKUP_MAX_FILES",
    ),
    retentionDays: policy.retentionDays ?? parsePositiveInteger(
      process.env.VECTOR_BACKUP_RETENTION_DAYS,
      DEFAULT_RETENTION_DAYS,
      "VECTOR_BACKUP_RETENTION_DAYS",
    ),
  };
}

export async function pruneSqliteBackups(options: {
  backupDir?: string;
  keepPath?: string;
  now?: Date;
  policy?: Partial<BackupRetentionPolicy>;
} = {}) {
  const backupDir = resolveBackupDirectory(options.backupDir);
  const policy = resolveBackupRetentionPolicy(options.policy);
  const cutoffMs = (options.now ?? new Date()).getTime() - policy.retentionDays * 24 * 60 * 60 * 1000;
  const keepPath = options.keepPath ? path.resolve(options.keepPath) : null;
  const entries = await readdir(backupDir, { withFileTypes: true });

  const backups = await Promise.all(entries
    .filter((entry) => entry.isFile() && /^vector-sqlite-.+\.db$/.test(entry.name))
    .map(async (entry) => {
      const backupPath = path.join(backupDir, entry.name);
      const metadata = await stat(backupPath);
      return {
        path: backupPath,
        mtimeMs: metadata.mtimeMs,
        sizeBytes: metadata.size,
      };
    }));

  const sorted = backups.sort((a, b) => b.mtimeMs - a.mtimeMs);
  const candidates = sorted.filter((backup) => backup.path !== keepPath);
  const pruned: PrunedBackup[] = [];
  const deletePaths = new Map<string, PrunedBackup>();

  for (const backup of candidates) {
    if (backup.mtimeMs < cutoffMs) {
      deletePaths.set(backup.path, {
        path: backup.path,
        reason: "age",
        sizeBytes: backup.sizeBytes,
      });
    }
  }

  candidates.slice(Math.max(0, policy.maxFiles - 1)).forEach((backup) => {
    if (!deletePaths.has(backup.path)) {
      deletePaths.set(backup.path, {
        path: backup.path,
        reason: "count",
        sizeBytes: backup.sizeBytes,
      });
    }
  });

  for (const backup of deletePaths.values()) {
    await unlink(backup.path);
    pruned.push(backup);
  }

  return pruned;
}

export async function createSqliteBackup(options: {
  databaseUrl?: string;
  backupDir?: string;
  now?: Date;
  prune?: boolean;
  retention?: Partial<BackupRetentionPolicy>;
} = {}): Promise<SqliteBackupResult> {
  const now = options.now ?? new Date();
  const sourcePath = resolveSqliteFilePath(options.databaseUrl);
  const backupDir = resolveBackupDirectory(options.backupDir);
  const targetPath = path.join(backupDir, createSqliteBackupFileName(now));

  await mkdir(backupDir, { recursive: true });

  const { default: Database } = await import("better-sqlite3");
  const db = new Database(sourcePath, { readonly: true, fileMustExist: true });

  try {
    await db.backup(targetPath);
  } finally {
    db.close();
  }

  const metadata = await stat(targetPath);
  const prunedBackups = options.prune === false
    ? []
    : await pruneSqliteBackups({
        backupDir,
        keepPath: targetPath,
        now,
        policy: options.retention,
      });

  return {
    createdAt: now.toISOString(),
    prunedBackups,
    sourcePath,
    targetPath,
    sizeBytes: metadata.size,
  };
}

// ---------------------------------------------------------------------------
// Startup bootstrap — applies the checked-in migration SQL to a brand-new
// SQLite file and optionally seeds demo data. Exists for hosts with ephemeral
// filesystems (e.g. Firebase App Hosting) where the database must be created
// on every instance start; invoked from src/instrumentation.ts behind
// VECTOR_BOOTSTRAP_DB. Persistent deployments keep using `prisma migrate
// deploy` — this bootstrap refuses to touch a database that already has
// tables, so the two paths cannot conflict.
// ---------------------------------------------------------------------------

export type SqliteBootstrapResult = {
  databasePath: string;
  migrationsApplied: string[];
  seeded: boolean;
};

const DEFAULT_MIGRATIONS_DIR = () =>
  path.join(/*turbopackIgnore: true*/ process.cwd(), "prisma", "migrations");

// Same PBKDF2 parameters as src/lib/password.ts, re-implemented because this
// module must stay import-free for the standalone-transpile test harness.
const hashDemoPassword = (password: string, salt: string) =>
  pbkdf2Sync(password, salt, 310_000, 32, "sha256").toString("base64url");

const DEMO_PASSWORD = "vector-demo";

const DEMO_USERS = [
  { id: "usr_1", email: "alice@vector.local", name: "Alice Vance", avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop&crop=faces" },
  { id: "usr_2", email: "bob@vector.local", name: "Bob Miller", avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=faces" },
  { id: "usr_3", email: "charlie@vector.local", name: "Charlie Song", avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop&crop=faces" },
];

const DEMO_PROJECTS = [
  { id: "VEC", name: "Vector", description: "Local Linear/Jira clone project tracker" },
  { id: "KATA", name: "Kata", description: "LeetCode training workspace" },
  { id: "ONYX", name: "Onyx", description: "Knowledge base and document manager" },
];

const DEMO_ISSUES = [
  { id: "VEC-1", title: "Setup SQLite database with Prisma integration", description: "Initialize Prisma and define models for Project, Issue, User, and Activity logs.", status: "DONE", priority: "HIGH", gitBranch: "feature/VEC-1-prisma-setup", assigneeId: "usr_1", creatorId: "usr_2" },
  { id: "VEC-2", title: "Design premium dark-slate keyboard-first dashboard", description: "Create interactive dashboard with search filters, project groups, and keyboard shortcuts.", status: "IN_PROGRESS", priority: "URGENT", gitBranch: "feature/VEC-2-tui-dashboard", assigneeId: "usr_2", creatorId: "usr_1" },
  { id: "VEC-3", title: "Implement local git watcher daemon", description: "Watch for git branch creations and merges, updating issue statuses automatically.", status: "TODO", priority: "MEDIUM", gitBranch: null, assigneeId: "usr_3", creatorId: "usr_1" },
  { id: "KATA-1", title: "Solve two-sum problem using HashMap", description: "Write tests and benchmark performance for the HashMap approach.", status: "DONE", priority: "LOW", gitBranch: null, assigneeId: "usr_3", creatorId: "usr_3" },
  { id: "ONYX-1", title: "Create document editor toolbar", description: "Implement rich text toolbar with bold, italic, code block, and markdown toggle shortcuts.", status: "BACKLOG", priority: "HIGH", gitBranch: null, assigneeId: "usr_1", creatorId: "usr_3" },
];

async function readMigrationScripts(migrationsDir: string) {
  const entries = await readdir(migrationsDir, { withFileTypes: true });
  const migrationNames = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  const scripts: Array<{ name: string; sql: string }> = [];
  for (const name of migrationNames) {
    const sqlPath = path.join(migrationsDir, name, "migration.sql");
    const sql = await readFile(sqlPath, "utf8").catch(() => null);
    if (sql) scripts.push({ name, sql });
  }
  return scripts;
}

export async function bootstrapSqliteDatabase(options: {
  databaseUrl?: string;
  migrationsDir?: string;
  seedDemoData?: boolean;
  now?: Date;
  // Injectable so the standalone-transpile test harness (which cannot resolve
  // bare module specifiers from data: URLs) can pass the driver in.
  driver?: SqliteDriver;
} = {}): Promise<SqliteBootstrapResult> {
  const databasePath = resolveSqliteFilePath(options.databaseUrl);
  const migrationsDir = options.migrationsDir ?? DEFAULT_MIGRATIONS_DIR();

  await mkdir(path.dirname(databasePath), { recursive: true });

  const Database = options.driver ?? (await import("better-sqlite3")).default;
  const db = new Database(databasePath);
  const migrationsApplied: string[] = [];
  let seeded = false;

  try {
    const hasSchema = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'User'")
      .get() !== undefined;

    if (!hasSchema) {
      const scripts = await readMigrationScripts(migrationsDir);
      if (scripts.length === 0) {
        throw new Error(`No migration scripts found in ${migrationsDir}.`);
      }
      for (const script of scripts) {
        db.exec(script.sql);
        migrationsApplied.push(script.name);
      }
    }

    if (options.seedDemoData) {
      const userCount = db.prepare('SELECT COUNT(*) AS count FROM "User"').get() as { count: number };
      if (userCount.count === 0) {
        const timestamp = (options.now ?? new Date()).toISOString();

        const insertUser = db.prepare(
          'INSERT INTO "User" (id, email, name, "avatarUrl", "passwordHash", "passwordSalt") VALUES (?, ?, ?, ?, ?, ?)'
        );
        for (const user of DEMO_USERS) {
          const salt = randomBytes(16).toString("base64url");
          insertUser.run(user.id, user.email, user.name, user.avatarUrl, hashDemoPassword(DEMO_PASSWORD, salt), salt);
        }

        const insertProject = db.prepare(
          'INSERT INTO "Project" (id, name, description, "createdAt") VALUES (?, ?, ?, ?)'
        );
        for (const project of DEMO_PROJECTS) {
          insertProject.run(project.id, project.name, project.description, timestamp);
        }

        const insertIssue = db.prepare(
          'INSERT INTO "Issue" (id, title, description, status, priority, "gitBranch", "createdAt", "updatedAt", "projectId", "assigneeId", "creatorId") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        const insertActivity = db.prepare(
          'INSERT INTO "Activity" (id, "issueId", action, timestamp) VALUES (?, ?, ?, ?)'
        );
        for (const issue of DEMO_ISSUES) {
          insertIssue.run(
            issue.id,
            issue.title,
            issue.description,
            issue.status,
            issue.priority,
            issue.gitBranch,
            timestamp,
            timestamp,
            issue.id.split("-")[0],
            issue.assigneeId,
            issue.creatorId,
          );
          insertActivity.run(randomUUID(), issue.id, "Issue created by demo bootstrap.", timestamp);
        }

        seeded = true;
      }
    }
  } finally {
    db.close();
  }

  return { databasePath, migrationsApplied, seeded };
}
