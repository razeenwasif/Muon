"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { pbkdf2Sync, randomBytes } = require("node:crypto");

// Mirrors src/lib/password.ts. Kept in sync by the parameters below rather than
// by import: that module lives inside the compiled Next bundle.
const PBKDF2_ITERATIONS = 310_000;
const PBKDF2_BYTES = 32;
const PBKDF2_DIGEST = "sha256";

const hashPassword = (password, salt) =>
  pbkdf2Sync(password, salt, PBKDF2_ITERATIONS, PBKDF2_BYTES, PBKDF2_DIGEST).toString("base64url");

/**
 * better-sqlite3 ships inside the traced server bundle. Loading that copy keeps
 * one native binary in the package, built against the Electron ABI so it works
 * both here (main process) and in the server child.
 */
function loadDriver(serverDir) {
  return require(path.join(serverDir, "node_modules", "better-sqlite3"));
}

/**
 * Applies migrations in filename order, exactly as src/lib/sqlite-backup.ts
 * does on the server. Migration SQL is traced into the bundle by
 * `outputFileTracingIncludes` in next.config.ts.
 */
function applyMigrations(db, serverDir) {
  const migrationsDir = path.join(serverDir, "prisma", "migrations");
  const names = fs
    .readdirSync(migrationsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  const applied = [];
  for (const name of names) {
    const sqlPath = path.join(migrationsDir, name, "migration.sql");
    if (!fs.existsSync(sqlPath)) continue;
    db.exec(fs.readFileSync(sqlPath, "utf8"));
    applied.push(name);
  }

  if (applied.length === 0) {
    throw new Error(`No migration scripts found in ${migrationsDir}`);
  }
  return applied;
}

// Vector has no create-project path (no API route, no UI) — projects only ever
// came from the demo seed. Without one, a fresh install cannot file any issue,
// so first run provisions a single starter project.
const STARTER_PROJECT = {
  id: "VEC",
  name: "Vector",
  description: "Default workspace",
};

/**
 * Brings the user-data database up to date and guarantees an account to sign in
 * as plus somewhere to file issues. Runs to completion before the server
 * starts, so nothing else holds the database while it writes.
 *
 * @returns {{ userId: string, migrationsApplied: string[], createdAccount: boolean,
 *   createdProject: boolean }}
 */
function bootstrapDatabase({ serverDir, databasePath, config }) {
  fs.mkdirSync(path.dirname(databasePath), { recursive: true });

  const Database = loadDriver(serverDir);
  const db = new Database(databasePath);
  let migrationsApplied = [];
  let createdAccount = false;
  let createdProject = false;
  let userId = config.ownerUserId;

  try {
    const hasSchema =
      db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'User'").get() !==
      undefined;

    if (!hasSchema) migrationsApplied = applyMigrations(db, serverDir);

    const owner = db.prepare('SELECT id FROM "User" WHERE id = ?').get(config.ownerUserId);

    if (!owner) {
      // An existing database (a copied dev.db, say) already has accounts —
      // adopt the first one instead of adding a redundant owner.
      const existing = db.prepare('SELECT id FROM "User" ORDER BY rowid LIMIT 1').get();

      if (existing) {
        userId = existing.id;
      } else {
        const salt = randomBytes(16).toString("base64url");
        db.prepare(
          'INSERT INTO "User" (id, email, name, "avatarUrl", "passwordHash", "passwordSalt") VALUES (?, ?, ?, ?, ?, ?)'
        ).run(
          config.ownerUserId,
          config.ownerEmail,
          config.ownerName,
          null,
          hashPassword(config.ownerPassword, salt),
          salt
        );
        createdAccount = true;
      }
    }

    const projectCount = db.prepare('SELECT COUNT(*) AS count FROM "Project"').get();
    if (projectCount.count === 0) {
      db.prepare(
        'INSERT INTO "Project" (id, name, description, "createdAt") VALUES (?, ?, ?, ?)'
      ).run(
        STARTER_PROJECT.id,
        STARTER_PROJECT.name,
        STARTER_PROJECT.description,
        new Date().toISOString()
      );
      createdProject = true;
    }
  } finally {
    db.close();
  }

  return { userId, migrationsApplied, createdAccount, createdProject };
}

module.exports = { bootstrapDatabase };
