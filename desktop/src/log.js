"use strict";

const fs = require("node:fs");
const path = require("node:path");

let stream = null;

/**
 * A packaged Windows app has no attached console, so startup failures are
 * invisible without a log file. Everything goes to userData/vector-desktop.log.
 */
function initLogging(userDataDir) {
  fs.mkdirSync(userDataDir, { recursive: true });
  const logPath = path.join(userDataDir, "vector-desktop.log");

  // Truncate on launch: this is a debugging aid for the current session, not an
  // audit trail, and an unbounded file would grow forever.
  stream = fs.createWriteStream(logPath, { flags: "w" });
  log("info", `Vector desktop starting (pid ${process.pid})`);
  return logPath;
}

function log(level, message) {
  const line = `[${new Date().toISOString()}] ${level.toUpperCase()} ${message}`;
  if (level === "error") console.error(line);
  else console.log(line);
  stream?.write(`${line}\n`);
}

module.exports = {
  initLogging,
  info: (message) => log("info", message),
  warn: (message) => log("warn", message),
  error: (message) => log("error", message),
};
