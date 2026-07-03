#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */
const Database = require("better-sqlite3");
const { mkdir, readdir, stat, unlink } = require("fs/promises");
const path = require("path");

require("dotenv").config({ path: path.join(process.cwd(), ".env"), quiet: true });

const defaultDatabaseUrl = () => `file:${path.join(process.cwd(), "dev.db")}`;
const defaultBackupDir = () => process.env.VECTOR_BACKUP_DIR || path.join(process.cwd(), "backups");
const defaultMaxFiles = 30;
const defaultRetentionDays = 30;

function resolveSqliteFilePath(databaseUrl = process.env.DATABASE_URL || defaultDatabaseUrl()) {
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
    : path.resolve(process.cwd(), decodeURIComponent(withoutQuery));
}

function resolveBackupDirectory(backupDir = defaultBackupDir()) {
  return path.isAbsolute(backupDir) ? backupDir : path.resolve(process.cwd(), backupDir);
}

function createBackupFileName(now = new Date()) {
  return `vector-sqlite-${now.toISOString().replace(/[:.]/g, "-")}.db`;
}

function getOptionValue(args, name) {
  const index = args.indexOf(name);
  if (index === -1) return null;
  return args[index + 1] || null;
}

function parsePositiveInteger(value, fallback, name) {
  if (value === null || value === undefined || value === "") return fallback;

  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`${name} must be a positive integer.`);
  }

  return parsed;
}

function resolveRetentionPolicy(args) {
  return {
    maxFiles: parsePositiveInteger(
      getOptionValue(args, "--max-files") || process.env.VECTOR_BACKUP_MAX_FILES,
      defaultMaxFiles,
      "VECTOR_BACKUP_MAX_FILES",
    ),
    retentionDays: parsePositiveInteger(
      getOptionValue(args, "--retention-days") || process.env.VECTOR_BACKUP_RETENTION_DAYS,
      defaultRetentionDays,
      "VECTOR_BACKUP_RETENTION_DAYS",
    ),
  };
}

async function pruneBackups({ backupDir, keepPath, policy, now = new Date() }) {
  const entries = await readdir(backupDir, { withFileTypes: true });
  const cutoffMs = now.getTime() - policy.retentionDays * 24 * 60 * 60 * 1000;
  const resolvedKeepPath = path.resolve(keepPath);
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
  const candidates = sorted.filter((backup) => backup.path !== resolvedKeepPath);
  const deletePaths = new Map();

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

  const pruned = [];
  for (const backup of deletePaths.values()) {
    await unlink(backup.path);
    pruned.push(backup);
  }

  return pruned;
}

async function main() {
  const args = process.argv.slice(2);
  const sourcePath = resolveSqliteFilePath();
  const outputPath = getOptionValue(args, "--output");
  const backupDir = resolveBackupDirectory(getOptionValue(args, "--dir") || defaultBackupDir());
  const shouldPrune = !args.includes("--no-prune");
  const retentionPolicy = resolveRetentionPolicy(args);
  const targetPath = outputPath
    ? path.resolve(process.cwd(), outputPath)
    : path.join(backupDir, createBackupFileName());

  await mkdir(path.dirname(targetPath), { recursive: true });

  const db = new Database(sourcePath, { readonly: true, fileMustExist: true });
  try {
    await db.backup(targetPath);
  } finally {
    db.close();
  }

  const metadata = await stat(targetPath);
  const pruned = shouldPrune
    ? await pruneBackups({
        backupDir: path.dirname(targetPath),
        keepPath: targetPath,
        policy: retentionPolicy,
      })
    : [];

  console.log(`Created SQLite backup: ${targetPath}`);
  console.log(`Source database: ${sourcePath}`);
  console.log(`Size: ${metadata.size} bytes`);
  console.log(`Retention: keeping ${retentionPolicy.maxFiles} files and ${retentionPolicy.retentionDays} days`);
  console.log(`Pruned backups: ${pruned.length}`);
  pruned.forEach((backup) => {
    console.log(`- ${backup.path} (${backup.reason}, ${backup.sizeBytes} bytes)`);
  });
}

main().catch((error) => {
  console.error(`Backup failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
