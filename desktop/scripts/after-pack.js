"use strict";

const fs = require("node:fs");
const fsp = require("node:fs/promises");
const path = require("node:path");

/**
 * Copies the assembled Next server bundle into the packaged app's resources.
 *
 * This deliberately bypasses electron-builder's `extraResources`: that path
 * applies its own dependency-tree filtering and silently drops the bundle's
 * node_modules, which leaves an app that installs cleanly and then fails to
 * boot. Copying here is unconditional and verifiable.
 */
module.exports = async function afterPack(context) {
  const source = path.resolve(__dirname, "..", "..", "dist", "desktop-server");
  // On macOS the resources folder lives inside the .app bundle.
  const resources =
    context.electronPlatformName === "darwin"
      ? path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`, "Contents", "Resources")
      : path.join(context.appOutDir, "resources");
  const target = path.join(resources, "server");

  if (!fs.existsSync(path.join(source, "server.js"))) {
    throw new Error(`Server bundle missing at ${source} — run prepare-server.mjs first.`);
  }

  await fsp.rm(target, { recursive: true, force: true });
  await fsp.cp(source, target, { recursive: true, dereference: true });

  const expected = countFiles(source);
  const actual = countFiles(target);
  if (actual !== expected) {
    throw new Error(`Server bundle copy is incomplete: ${actual} of ${expected} files`);
  }

  console.log(`  • copied server bundle  files=${actual} to=resources/server`);
};

function countFiles(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) total += countFiles(path.join(dir, entry.name));
    else total += 1;
  }
  return total;
}
