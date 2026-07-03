#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */
const Database = require("better-sqlite3");
const { copyFile, mkdir, stat } = require("fs/promises");
const path = require("path");

const requiredTables = ["User", "Project", "Issue", "Activity"];

require("dotenv").config({ path: path.join(process.cwd(), ".env"), quiet: true });

const defaultDatabaseUrl = () => `file:${path.join(process.cwd(), "dev.db")}`;

function resolveSqliteFilePath(databaseUrl = process.env.DATABASE_URL || defaultDatabaseUrl()) {
  if (!databaseUrl.startsWith("file:")) {
    throw new Error("Only SQLite file: DATABASE_URL values can be restored.");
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

function timestampSuffix(now = new Date()) {
  return now.toISOString().replace(/[:.]/g, "-");
}

function usage() {
  console.error("Usage: npm run db:restore -- <backup-file.db>");
}

function validateBackup(backupPath) {
  const db = new Database(backupPath, { readonly: true, fileMustExist: true });
  try {
    const integrity = db.prepare("PRAGMA integrity_check").get();
    if (!integrity || integrity.integrity_check !== "ok") {
      throw new Error("SQLite integrity_check failed.");
    }

    const tables = new Set(
      db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((row) => row.name),
    );
    const missingTables = requiredTables.filter((table) => !tables.has(table));
    if (missingTables.length > 0) {
      throw new Error(`Backup is missing required tables: ${missingTables.join(", ")}.`);
    }
  } finally {
    db.close();
  }
}

async function main() {
  const backupArg = process.argv[2];
  if (!backupArg) {
    usage();
    process.exit(1);
  }

  const backupPath = path.resolve(process.cwd(), backupArg);
  await stat(backupPath);
  validateBackup(backupPath);

  const targetPath = resolveSqliteFilePath();
  if (backupPath === targetPath) {
    throw new Error("Backup path and target database path are the same file.");
  }

  await mkdir(path.dirname(targetPath), { recursive: true });

  let safetyCopyPath = null;
  try {
    await stat(targetPath);
    safetyCopyPath = `${targetPath}.pre-restore-${timestampSuffix()}.bak`;
    await copyFile(targetPath, safetyCopyPath);
  } catch (error) {
    if (!error || error.code !== "ENOENT") {
      throw error;
    }
  }

  await copyFile(backupPath, targetPath);

  console.log(`Restored SQLite database: ${targetPath}`);
  console.log(`Backup source: ${backupPath}`);
  if (safetyCopyPath) {
    console.log(`Previous database copy: ${safetyCopyPath}`);
  }
}

main().catch((error) => {
  console.error(`Restore failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
