"use strict";

const http = require("node:http");
const path = require("node:path");
const { fork } = require("node:child_process");
const log = require("./log");

const READY_TIMEOUT_MS = 90_000;
const POLL_INTERVAL_MS = 200;

let child = null;
let exitReason = null;
let stopping = false;

/**
 * Runs the Next standalone server in a child process. The Electron binary is
 * reused as the Node runtime (ELECTRON_RUN_AS_NODE), so no separate Node
 * install is required on the user's machine and native modules only ever need
 * to be built for the Electron ABI.
 *
 * @param onUnexpectedExit called if the server dies while the app is running.
 */
function startServer({ serverDir, env, onUnexpectedExit }) {
  const entry = path.join(serverDir, "server.js");
  exitReason = null;
  stopping = false;

  child = fork(entry, [], {
    cwd: serverDir,
    env,
    execPath: process.execPath,
    stdio: ["ignore", "pipe", "pipe", "ipc"],
  });

  child.stdout.on("data", (chunk) => log.info(`[server] ${chunk.toString().trimEnd()}`));
  child.stderr.on("data", (chunk) => log.error(`[server] ${chunk.toString().trimEnd()}`));

  child.once("exit", (code, signal) => {
    child = null;
    if (stopping) return;
    exitReason = `Server exited unexpectedly (code ${code}, signal ${signal})`;
    log.error(exitReason);
    onUnexpectedExit?.(exitReason);
  });
}

/** Resolves once /api/health reports the server and its database are usable. */
async function waitForReady(port) {
  const deadline = Date.now() + READY_TIMEOUT_MS;

  while (Date.now() < deadline) {
    // Losing the child is terminal: report it instead of polling a dead port
    // until the timeout expires with a misleading message.
    if (exitReason) throw new Error(exitReason);
    if (await pingHealth(port)) return;
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }

  throw new Error(`Server did not become ready within ${READY_TIMEOUT_MS / 1000}s`);
}

function pingHealth(port) {
  return new Promise((resolve) => {
    const request = http.get(
      { host: "127.0.0.1", port, path: "/api/health", timeout: 2000 },
      (response) => {
        response.resume();
        resolve(response.statusCode === 200);
      }
    );
    request.on("timeout", () => request.destroy());
    request.on("error", () => resolve(false));
  });
}

/** Stops the server, escalating to SIGKILL if it does not exit promptly. */
function stopServer() {
  if (!child) return;

  stopping = true;
  const target = child;
  child = null;

  const force = setTimeout(() => target.kill("SIGKILL"), 3000);
  force.unref();
  target.once("exit", () => clearTimeout(force));
  target.kill();
}

module.exports = { startServer, stopServer, waitForReady };
