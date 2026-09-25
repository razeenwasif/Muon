"use strict";

const { app } = require("electron");
const net = require("node:net");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { randomBytes, randomUUID } = require("node:crypto");

// Stable across releases: Windows keys taskbar pins to this AppUserModelID, so
// changing it would orphan every pin a user has already made.
const APP_ID = "com.razeenwasif.vector";

/**
 * The assembled Next.js standalone bundle (server.js + traced node_modules +
 * .next/static + public). `npm run desktop:prepare` builds it into dist/; the
 * packaged app carries the same tree in resources/server.
 */
function resolveServerDir() {
  return app.isPackaged
    ? path.join(process.resourcesPath, "server")
    : path.join(__dirname, "..", "..", "dist", "desktop-server");
}

const userDataDir = () => app.getPath("userData");
const databaseFile = () => path.join(userDataDir(), "vector.db");
const backupDir = () => path.join(userDataDir(), "backups");
const configFile = () => path.join(userDataDir(), "desktop-config.json");

/**
 * Per-installation secrets and identifiers. The auth secret signs session
 * cookies, so it must survive restarts — regenerating it would invalidate the
 * signed-in session on every launch.
 */
function loadConfig() {
  let stored = {};
  try {
    stored = JSON.parse(fs.readFileSync(configFile(), "utf8"));
  } catch {
    // Missing or corrupt config: fall through and rebuild it from defaults.
  }

  const config = {
    authSecret: stored.authSecret || randomBytes(48).toString("base64url"),
    ownerUserId: stored.ownerUserId || `usr_${randomUUID()}`,
    ownerEmail: stored.ownerEmail || "owner@vector.local",
    ownerName: stored.ownerName || defaultOwnerName(),
    // Never surfaced in the UI: the desktop app signs itself in with the
    // session cookie. It exists only so the row has valid credentials.
    ownerPassword: stored.ownerPassword || randomBytes(24).toString("base64url"),
    windowBounds: stored.windowBounds || null,
  };

  if (JSON.stringify(stored) !== JSON.stringify(config)) saveConfig(config);
  return config;
}

function saveConfig(config) {
  fs.mkdirSync(userDataDir(), { recursive: true });
  fs.writeFileSync(configFile(), JSON.stringify(config, null, 2), { mode: 0o600 });
}

function defaultOwnerName() {
  try {
    const { username } = os.userInfo();
    if (!username) return "Me";
    return username.charAt(0).toUpperCase() + username.slice(1);
  } catch {
    return "Me";
  }
}

/** Ask the OS for an unused loopback port. */
function findFreePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.unref();
    probe.on("error", reject);
    probe.listen({ host: "127.0.0.1", port: 0 }, () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

/**
 * Environment for the Next server child. Every writable location is redirected
 * into userData because the install directory (Program Files) is read-only.
 */
function serverEnv({ port, authSecret }) {
  return {
    ...process.env,
    // Runs the Electron binary as a plain Node process for the child.
    ELECTRON_RUN_AS_NODE: "1",
    NODE_ENV: "production",
    PORT: String(port),
    HOSTNAME: "127.0.0.1",
    DATABASE_URL: `file:${databaseFile().replace(/\\/g, "/")}`,
    VECTOR_BACKUP_DIR: backupDir(),
    VECTOR_AUTH_SECRET: authSecret,
    VECTOR_ENABLE_HSTS: "false",
    // The desktop launcher migrates the database before the server starts, so
    // the server-side bootstrap has nothing left to do.
    VECTOR_BOOTSTRAP_DB: "false",
    DEPLOYMENT_VERSION: `desktop-${app.getVersion()}`,
  };
}

module.exports = {
  APP_ID,
  backupDir,
  configFile,
  databaseFile,
  findFreePort,
  loadConfig,
  resolveServerDir,
  saveConfig,
  serverEnv,
  userDataDir,
};
