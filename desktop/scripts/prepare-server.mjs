/**
 * Assembles the Next.js standalone server into a self-contained tree the
 * desktop app can ship, and swaps the one native module in it for a binary
 * built against the target platform's Electron ABI.
 *
 * This is what makes cross-building work: everything in a Next standalone
 * bundle is portable JavaScript except better-sqlite3, and upstream publishes
 * Electron prebuilds for every platform we care about.
 *
 * Usage: node desktop/scripts/prepare-server.mjs [--platform win32] [--arch x64]
 */

import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getAbi } from "node-abi";

const require = createRequire(import.meta.url);
const desktopDir = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const repoRoot = path.resolve(desktopDir, "..");

const OUT_DIR = path.join(repoRoot, "dist", "desktop-server");
const CACHE_DIR = path.join(desktopDir, ".cache", "prebuilds");

// Linux-only image binaries. Vector sets `images.unoptimized`, so Next never
// loads sharp at runtime — but the tracer bundles it anyway, and shipping a
// Linux libvips inside a Windows app is 17MB of guaranteed dead weight.
const DROP_FROM_BUNDLE = ["@img", "sharp"];

const args = parseArgs(process.argv.slice(2));
const platform = args.platform ?? process.platform;
const arch = args.arch ?? process.arch;

await main();

async function main() {
  const standalone = path.join(repoRoot, ".next", "standalone");
  if (!fs.existsSync(path.join(standalone, "server.js"))) {
    throw new Error("No .next/standalone build found — run `npm run build` first.");
  }

  console.log(`Assembling desktop server bundle for ${platform}-${arch}`);

  await fsp.rm(OUT_DIR, { recursive: true, force: true });
  await fsp.mkdir(path.dirname(OUT_DIR), { recursive: true });

  // 1. The traced server: server.js, node_modules, .next/server, prisma/migrations.
  //
  // Dereference: Next externalizes native packages through symlinks under
  // .next/node_modules, and fs.cp rewrites those relative links into absolute
  // ones pointing back at the source tree — which would make the packaged app
  // load better-sqlite3 from the build machine's path. Real directories also
  // avoid Windows symlink privileges entirely.
  // Skip the repo's own dist/: Turbopack traces the whole project folder, so
  // without this a previous Muon.app would be nested inside the next one.
  await fsp.cp(standalone, OUT_DIR, {
    recursive: true,
    dereference: true,
    filter: (src) => path.relative(standalone, src).split(path.sep)[0] !== "dist",
  });

  // 2. Client assets, which the standalone output deliberately leaves out.
  await fsp.cp(path.join(repoRoot, ".next", "static"), path.join(OUT_DIR, ".next", "static"), {
    recursive: true,
  });
  await fsp.cp(path.join(repoRoot, "public"), path.join(OUT_DIR, "public"), { recursive: true });

  // 3. Drop host-platform binaries that would otherwise ride along.
  for (const name of DROP_FROM_BUNDLE) {
    await fsp.rm(path.join(OUT_DIR, "node_modules", name), { recursive: true, force: true });
  }

  // 4. Replace the host-built native module with the Electron/target build.
  await installBetterSqlite3();

  await verifyBundle();
  console.log(`Bundle ready: ${path.relative(repoRoot, OUT_DIR)}`);
}

async function installBetterSqlite3() {
  const version = require("better-sqlite3/package.json").version;
  const electronVersion = require("electron/package.json").version;
  const abi = getAbi(electronVersion, "electron");

  const name = `better-sqlite3-v${version}-electron-v${abi}-${platform}-${arch}`;
  const url = `https://github.com/WiseLibs/better-sqlite3/releases/download/v${version}/${name}.tar.gz`;
  const archive = path.join(CACHE_DIR, `${name}.tar.gz`);

  console.log(`  better-sqlite3 ${version} for Electron ${electronVersion} (ABI ${abi})`);

  if (!fs.existsSync(archive)) {
    await fsp.mkdir(CACHE_DIR, { recursive: true });
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(
        `No prebuilt better-sqlite3 for ${platform}-${arch} at Electron ABI ${abi} ` +
          `(HTTP ${response.status}). Pin Electron to a version with published prebuilds.\n${url}`
      );
    }
    await fsp.writeFile(archive, Buffer.from(await response.arrayBuffer()));
  }

  // The archive follows the prebuild-install layout: build/Release/*.node
  const stage = path.join(CACHE_DIR, name);
  await fsp.rm(stage, { recursive: true, force: true });
  await fsp.mkdir(stage, { recursive: true });
  execFileSync("tar", ["-xzf", archive, "-C", stage]);

  const binary = path.join(stage, "build", "Release", "better_sqlite3.node");
  if (!fs.existsSync(binary)) {
    throw new Error(`Prebuild archive did not contain build/Release/better_sqlite3.node: ${archive}`);
  }

  // Dereferencing the bundle leaves more than one copy of the package, and the
  // server may load through any of them. Replace every copy.
  const targets = findFiles(OUT_DIR, "better_sqlite3.node");
  if (targets.length === 0) {
    throw new Error("No better_sqlite3.node found in the bundle to replace.");
  }

  for (const target of targets) {
    await fsp.copyFile(binary, target);
    assertBinaryFormat(target);
    console.log(`    replaced ${path.relative(OUT_DIR, target)}`);
  }
}

function findFiles(dir, name, found = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) findFiles(full, name, found);
    else if (entry.isFile() && entry.name === name) found.push(full);
  }
  return found;
}

/**
 * A wrong-platform .node only fails at runtime, inside a packaged app, with an
 * opaque error. Check the executable magic here instead.
 */
function assertBinaryFormat(binary) {
  const header = Buffer.alloc(4);
  const fd = fs.openSync(binary, "r");
  fs.readSync(fd, header, 0, 4, 0);
  fs.closeSync(fd);

  const expected = { win32: "MZ", linux: "\x7fELF", darwin: null };
  const magic = expected[platform];
  if (magic && !header.toString("binary").startsWith(magic)) {
    throw new Error(`better_sqlite3.node is not a ${platform} binary (magic: ${header.toString("hex")})`);
  }
}

/** Fail the build now rather than in a packaged app that shows a blank window. */
async function verifyBundle() {
  const required = [
    "server.js",
    ".next/static",
    "public",
    "prisma/migrations",
    "node_modules/next",
    "node_modules/better-sqlite3/build/Release/better_sqlite3.node",
    "node_modules/@prisma/client",
  ];

  const missing = required.filter((entry) => !fs.existsSync(path.join(OUT_DIR, entry)));
  if (missing.length) {
    throw new Error(`Bundle is incomplete, missing: ${missing.join(", ")}`);
  }

  // A symlink here means something still points outside the bundle, which only
  // shows up as a failure on the user's machine.
  const links = findSymlinks(OUT_DIR);
  if (links.length) {
    throw new Error(
      `Bundle contains symlinks that will not survive packaging:\n  ${links
        .map((link) => path.relative(OUT_DIR, link))
        .join("\n  ")}`
    );
  }
}

function findSymlinks(dir, found = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) found.push(full);
    else if (entry.isDirectory()) findSymlinks(full, found);
  }
  return found;
}

function parseArgs(argv) {
  const parsed = {};
  for (let i = 0; i < argv.length; i += 1) {
    const match = /^--(platform|arch)(?:=(.+))?$/.exec(argv[i]);
    if (!match) continue;
    parsed[match[1]] = match[2] ?? argv[++i];
  }
  return parsed;
}
