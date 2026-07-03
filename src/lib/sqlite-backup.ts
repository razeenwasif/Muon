import { mkdir, readdir, stat, unlink } from "node:fs/promises";
import path from "node:path";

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
