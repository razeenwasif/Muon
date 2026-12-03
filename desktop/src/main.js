"use strict";

const { app, BrowserWindow, Menu, dialog, session, shell } = require("electron");
const path = require("node:path");
const { createHmac } = require("node:crypto");

const log = require("./log");
const { bootstrapDatabase } = require("./bootstrap-db");
const { startServer, stopServer, waitForReady } = require("./next-server");
const {
  APP_ID,
  databaseFile,
  findFreePort,
  loadConfig,
  resolveServerDir,
  saveConfig,
  serverEnv,
  userDataDir,
} = require("./runtime");

const SESSION_COOKIE = "vector_session";
const BACKGROUND = "#08090a"; // --color-canvas, so there is no white flash.

let mainWindow = null;
let appUrl = null;
let config = null;

// Windows groups taskbar buttons and resolves pins by AppUserModelID. It must
// be set before any window is created and must match the ID that the installer
// stamps on the Start Menu shortcut, or pinning silently detaches.
if (process.platform === "win32") app.setAppUserModelId(APP_ID);

// SQLite allows a single writer, and a second copy would start a second server.
// Focus the running window instead.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", focusMainWindow);
  app.whenReady().then(main).catch(handleFatal);
}

async function main() {
  log.initLogging(userDataDir());
  config = loadConfig();

  createWindow();
  buildMenu();

  const serverDir = resolveServerDir();
  log.info(`Server bundle: ${serverDir}`);
  log.info(`Database: ${databaseFile()}`);

  const bootstrap = bootstrapDatabase({
    serverDir,
    databasePath: databaseFile(),
    config,
  });
  if (bootstrap.migrationsApplied.length) {
    log.info(`Applied migrations: ${bootstrap.migrationsApplied.join(", ")}`);
  }
  if (bootstrap.createdAccount) log.info(`Created local account ${config.ownerEmail}`);
  if (bootstrap.createdProject) log.info("Created starter project");

  // An adopted account (pre-existing database) becomes the account we sign in
  // as from now on.
  if (bootstrap.userId !== config.ownerUserId) {
    config.ownerUserId = bootstrap.userId;
    saveConfig(config);
  }

  const port = await findFreePort();
  appUrl = `http://127.0.0.1:${port}`;
  log.info(`Starting server on ${appUrl}`);

  startServer({
    serverDir,
    env: serverEnv({ port, authSecret: config.authSecret }),
    onUnexpectedExit: (reason) => showError(new Error(reason)),
  });
  await waitForReady(port);
  log.info("Server ready");

  await signIn();
  await mainWindow?.loadURL(appUrl);
}

/**
 * Muon authenticates with an HMAC-signed session cookie. This is a
 * single-user local app, so the launcher mints that cookie itself rather than
 * showing a login screen for credentials only it knows.
 */
async function signIn() {
  const signature = createHmac("sha256", config.authSecret)
    .update(config.ownerUserId)
    .digest("base64url");

  await session.defaultSession.cookies.set({
    url: appUrl,
    name: SESSION_COOKIE,
    value: `${config.ownerUserId}.${signature}`,
    httpOnly: true,
    sameSite: "lax",
    expirationDate: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 365,
  });
}

function createWindow() {
  const bounds = config.windowBounds ?? {};

  mainWindow = new BrowserWindow({
    width: bounds.width ?? 1440,
    height: bounds.height ?? 900,
    x: bounds.x,
    y: bounds.y,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: BACKGROUND,
    show: false,
    autoHideMenuBar: true,
    icon: path.join(__dirname, "..", "build", "icon.ico"),
    // macOS: no title bar strip; the traffic lights float over the sidebar,
    // which leaves room for them (html[data-desktop="mac"] in globals.css).
    ...(process.platform === "darwin"
      ? { titleBarStyle: "hiddenInset", trafficLightPosition: { x: 16, y: 16 } }
      : {}),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  if (bounds.maximized) mainWindow.maximize();
  mainWindow.once("ready-to-show", () => mainWindow.show());
  mainWindow.loadFile(path.join(__dirname, "loading.html"));

  mainWindow.on("close", rememberBounds);
  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  // Anything that is not the local app belongs in the user's browser.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    openExternal(url);
    return { action: "deny" };
  });
  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (appUrl && url.startsWith(appUrl)) return;
    event.preventDefault();
    openExternal(url);
  });
}

function openExternal(url) {
  if (/^https?:\/\//i.test(url)) shell.openExternal(url);
}

function rememberBounds() {
  if (!mainWindow) return;
  const maximized = mainWindow.isMaximized();
  config.windowBounds = {
    ...(maximized ? config.windowBounds : mainWindow.getNormalBounds()),
    maximized,
  };
  saveConfig(config);
}

function focusMainWindow() {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.focus();
}

function buildMenu() {
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: "File",
        submenu: [{ role: "quit" }],
      },
      {
        label: "Edit",
        submenu: [
          { role: "undo" },
          { role: "redo" },
          { type: "separator" },
          { role: "cut" },
          { role: "copy" },
          { role: "paste" },
          { role: "selectAll" },
        ],
      },
      {
        label: "View",
        submenu: [
          {
            label: "Reload",
            accelerator: "CmdOrCtrl+R",
            click: () => appUrl && mainWindow?.loadURL(appUrl),
          },
          { role: "toggleDevTools" },
          { type: "separator" },
          { role: "resetZoom" },
          { role: "zoomIn" },
          { role: "zoomOut" },
          { type: "separator" },
          { role: "togglefullscreen" },
        ],
      },
      {
        label: "Help",
        submenu: [
          {
            label: "Open Data Folder",
            click: () => shell.openPath(userDataDir()),
          },
          {
            label: "Open Log File",
            click: () => shell.openPath(path.join(userDataDir(), "vector-desktop.log")),
          },
          {
            label: "Sign In As Local User",
            click: async () => {
              await signIn();
              if (appUrl) mainWindow?.loadURL(appUrl);
            },
          },
          { type: "separator" },
          {
            label: "About Muon",
            click: () =>
              dialog.showMessageBox(mainWindow, {
                type: "info",
                title: "About Muon",
                message: `Muon ${app.getVersion()}`,
                detail:
                  `Local-first issue tracker.\n\n` +
                  `Electron ${process.versions.electron}\n` +
                  `Data folder: ${userDataDir()}`,
              }),
          },
        ],
      },
    ])
  );
}

function showError(error) {
  log.error(error.stack || String(error));
  if (!mainWindow) return;

  const details = `${error.message}\n\nLog: ${path.join(userDataDir(), "vector-desktop.log")}`;
  mainWindow.loadFile(path.join(__dirname, "error.html"), {
    query: { details },
  });
}

function handleFatal(error) {
  showError(error);
  if (!mainWindow) {
    dialog.showErrorBox("Muon failed to start", error.stack || String(error));
    app.quit();
  }
}

app.on("window-all-closed", () => app.quit());
app.on("before-quit", stopServer);
// Backstop for crashes and forced termination, so no orphaned server survives.
process.on("exit", stopServer);
