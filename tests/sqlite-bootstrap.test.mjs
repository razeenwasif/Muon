import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { createRequire } from "node:module";
import ts from "typescript";

const require = createRequire(import.meta.url);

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
const migrationsDir = new URL("../prisma/migrations", import.meta.url).pathname;
const Database = require("better-sqlite3");

const makeDbUrl = async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "vector-bootstrap-"));
  return { dir, url: `file:${path.join(dir, "vector.db")}` };
};

test("bootstrapSqliteDatabase creates the schema and seeds demo data", async () => {
  const { url } = await makeDbUrl();

  const result = await backup.bootstrapSqliteDatabase({
    databaseUrl: url,
    migrationsDir,
    seedDemoData: true,
    driver: Database,
  });

  assert.ok(result.migrationsApplied.length >= 3, "applies every checked-in migration");
  assert.equal(result.seeded, true);

  const db = new Database(result.databasePath, { readonly: true });
  try {
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM "User"').get().count, 3);
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM "Project"').get().count, 3);
    assert.ok(db.prepare('SELECT COUNT(*) AS count FROM "Issue"').get().count >= 5);
    const alice = db.prepare('SELECT email, "passwordHash", "passwordSalt" FROM "User" WHERE id = ?').get("usr_1");
    assert.equal(alice.email, "alice@vector.local");
    assert.ok(alice.passwordHash.length > 0 && alice.passwordSalt.length > 0);
  } finally {
    db.close();
  }
});

test("bootstrapSqliteDatabase is idempotent and never reseeds existing data", async () => {
  const { url } = await makeDbUrl();

  await backup.bootstrapSqliteDatabase({ databaseUrl: url, migrationsDir, seedDemoData: true, driver: Database });
  const second = await backup.bootstrapSqliteDatabase({ databaseUrl: url, migrationsDir, seedDemoData: true, driver: Database });

  assert.deepEqual(second.migrationsApplied, []);
  assert.equal(second.seeded, false);

  const db = new Database(second.databasePath, { readonly: true });
  try {
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM "User"').get().count, 3);
  } finally {
    db.close();
  }
});

test("bootstrapSqliteDatabase leaves the database empty without the seed flag", async () => {
  const { url } = await makeDbUrl();

  const result = await backup.bootstrapSqliteDatabase({ databaseUrl: url, migrationsDir, driver: Database });

  assert.equal(result.seeded, false);

  const db = new Database(result.databasePath, { readonly: true });
  try {
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM "User"').get().count, 0);
  } finally {
    db.close();
  }
});
