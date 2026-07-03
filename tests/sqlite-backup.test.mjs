import assert from "node:assert/strict";
import { mkdir, readFile, stat, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import ts from "typescript";

const loadBackupModule = async () => {
  const source = await readFile(new URL("../src/lib/sqlite-backup.ts", import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ES2022,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const encoded = Buffer.from(outputText).toString("base64");
  return import(`data:text/javascript;base64,${encoded}`);
};

const backup = await loadBackupModule();

test("resolveSqliteFilePath supports absolute and relative Prisma file URLs", () => {
  assert.equal(backup.resolveSqliteFilePath("file:/data/vector.db"), "/data/vector.db");
  assert.equal(
    backup.resolveSqliteFilePath("file:./prisma/dev.db"),
    path.resolve(process.cwd(), "prisma/dev.db"),
  );
});

test("resolveSqliteFilePath decodes file URLs and rejects non-sqlite URLs", () => {
  assert.equal(
    backup.resolveSqliteFilePath("file:./tmp/vector%20backup.db"),
    path.resolve(process.cwd(), "tmp/vector backup.db"),
  );
  assert.throws(
    () => backup.resolveSqliteFilePath("postgresql://example/vector"),
    /Only SQLite file:/,
  );
});

test("backup directory and filename helpers produce stable paths", () => {
  const date = new Date("2026-06-27T01:02:03.004Z");

  assert.equal(
    backup.resolveBackupDirectory("./backups"),
    path.resolve(process.cwd(), "backups"),
  );
  assert.equal(backup.createSqliteBackupFileName(date), "vector-sqlite-2026-06-27T01-02-03-004Z.db");
});

test("resolveBackupRetentionPolicy reads explicit and environment values", () => {
  const previousMaxFiles = process.env.VECTOR_BACKUP_MAX_FILES;
  const previousRetentionDays = process.env.VECTOR_BACKUP_RETENTION_DAYS;

  try {
    process.env.VECTOR_BACKUP_MAX_FILES = "7";
    process.env.VECTOR_BACKUP_RETENTION_DAYS = "14";

    assert.deepEqual(backup.resolveBackupRetentionPolicy(), {
      maxFiles: 7,
      retentionDays: 14,
    });
    assert.deepEqual(backup.resolveBackupRetentionPolicy({ maxFiles: 2 }), {
      maxFiles: 2,
      retentionDays: 14,
    });
    process.env.VECTOR_BACKUP_MAX_FILES = "0";
    assert.throws(() => backup.resolveBackupRetentionPolicy(), /VECTOR_BACKUP_MAX_FILES/);
  } finally {
    if (previousMaxFiles === undefined) {
      delete process.env.VECTOR_BACKUP_MAX_FILES;
    } else {
      process.env.VECTOR_BACKUP_MAX_FILES = previousMaxFiles;
    }

    if (previousRetentionDays === undefined) {
      delete process.env.VECTOR_BACKUP_RETENTION_DAYS;
    } else {
      process.env.VECTOR_BACKUP_RETENTION_DAYS = previousRetentionDays;
    }
  }
});

test("pruneSqliteBackups removes old files and count overflow while preserving current backup", async () => {
  const backupDir = path.join(tmpdir(), `vector-backup-test-${process.pid}-${Date.now()}`);
  await mkdir(backupDir, { recursive: true });
  const now = new Date("2026-06-27T12:00:00.000Z");
  const fresh = path.join(backupDir, "vector-sqlite-2026-06-27T12-00-00-000Z.db");
  const recent = path.join(backupDir, "vector-sqlite-2026-06-26T12-00-00-000Z.db");
  const overflow = path.join(backupDir, "vector-sqlite-2026-06-25T12-00-00-000Z.db");
  const old = path.join(backupDir, "vector-sqlite-2026-05-01T12-00-00-000Z.db");
  const ignored = path.join(backupDir, "notes.txt");

  await Promise.all([
    writeFile(fresh, "fresh"),
    writeFile(recent, "recent"),
    writeFile(overflow, "overflow"),
    writeFile(old, "old"),
    writeFile(ignored, "ignored"),
  ]);
  await Promise.all([
    utimes(fresh, now, now),
    utimes(recent, new Date("2026-06-26T12:00:00.000Z"), new Date("2026-06-26T12:00:00.000Z")),
    utimes(overflow, new Date("2026-06-25T12:00:00.000Z"), new Date("2026-06-25T12:00:00.000Z")),
    utimes(old, new Date("2026-05-01T12:00:00.000Z"), new Date("2026-05-01T12:00:00.000Z")),
  ]);

  const pruned = await backup.pruneSqliteBackups({
    backupDir,
    keepPath: fresh,
    now,
    policy: {
      maxFiles: 2,
      retentionDays: 30,
    },
  });

  assert.deepEqual(pruned.map((entry) => ({ path: path.basename(entry.path), reason: entry.reason })), [
    { path: "vector-sqlite-2026-05-01T12-00-00-000Z.db", reason: "age" },
    { path: "vector-sqlite-2026-06-25T12-00-00-000Z.db", reason: "count" },
  ]);
  await stat(fresh);
  await stat(recent);
  await stat(ignored);
  await assert.rejects(() => stat(old), { code: "ENOENT" });
  await assert.rejects(() => stat(overflow), { code: "ENOENT" });
});
