# Vector Desktop (Windows)

A standalone Windows build of Vector: one installer, no Node.js, no npm, no
Docker on the target machine. It installs like any other desktop app and pins to
the taskbar.

## Build it

From a clean checkout:

```bash
npm install
npm --prefix desktop install
npm run desktop:build:win
```

The installer lands at `dist/desktop/Vector-Setup-0.1.0.exe` (~100 MB), and the
uninstalled app tree at `dist/desktop/win-unpacked/` if you want to run it
without installing.

`npm run desktop:build:win` runs three steps:

1. `next build` — produces `.next/standalone` (Vector already sets
   `output: "standalone"`).
2. `desktop/scripts/prepare-server.mjs` — assembles that into a portable server
   bundle at `dist/desktop-server` and swaps in Windows binaries.
3. `electron-builder` — wraps it in an Electron app and builds the NSIS installer.

Cross-building from Linux/WSL works and is what this was built and tested on;
`wine` must be installed for the NSIS step. Building on Windows works too.

To iterate locally without packaging:

```bash
npm run build && npm run desktop
```

## Pinning to the taskbar

Run the installer, launch Vector from the Start Menu, then right-click its
taskbar button → **Pin to taskbar**. Pinning the desktop shortcut directly works
as well.

This only behaves correctly because one string is identical in two places:

- `appId: com.razeenwasif.vector` in `desktop/electron-builder.yml`, which
  electron-builder stamps onto the Start Menu and desktop shortcuts as their
  AppUserModelID.
- `app.setAppUserModelId(APP_ID)` in `desktop/src/main.js`, which the running
  process declares to the shell.

If they ever drift, Windows treats the pinned shortcut and the running window as
two different applications: clicking the pin opens a *second* taskbar button
instead of activating the running one. **Do not change `APP_ID` after release** —
existing pins are keyed to it and would silently detach.

## How it works

Vector is a Next.js server app, so the desktop build ships the server rather
than trying to make it static:

```
Vector.exe (Electron main process)
  ├─ migrates %APPDATA%\Vector\vector.db, ensures an account + starter project
  ├─ forks the Next standalone server as a child process
  │    (the Electron binary itself, run as Node via ELECTRON_RUN_AS_NODE)
  ├─ polls /api/health until the server and database answer
  ├─ mints the session cookie, then
  └─ loads http://127.0.0.1:<random free port> in a BrowserWindow
```

The server binds to `127.0.0.1` on an OS-assigned free port, so it is never
exposed to the network and two copies never collide. A single-instance lock
keeps a second launch from starting a second server against the same SQLite
file; it focuses the existing window instead.

Cold start measured on the packaged Windows build: ~650 ms from launch to
server-ready.

### Signing in

Vector authenticates with an HMAC-signed session cookie, and has no signup
route. Rather than showing a login screen for credentials only the launcher
knows, the desktop app creates one local account on first run — named after your
Windows username, at `owner@vector.local` — and signs itself in by minting that
cookie directly. Its password is random and never displayed.

Authentication is still enforced: requests without the cookie get
`{"user": null}`. If you sign out, **Help → Sign In As Local User** signs back
in.

### Data locations

| What | Where |
| --- | --- |
| Database | `%APPDATA%\Vector\vector.db` |
| Backups | `%APPDATA%\Vector\backups\` |
| Secrets, window state | `%APPDATA%\Vector\desktop-config.json` |
| Startup log | `%APPDATA%\Vector\vector-desktop.log` |

**Help → Open Data Folder** opens that directory. Nothing is written to the
install directory, so a per-user install into `%LOCALAPPDATA%\Programs` needs no
administrator rights and never triggers UAC. Uninstalling leaves your issues in
place.

`desktop-config.json` holds the session-signing secret, so it is written
`0600`-equivalent and must not be committed or shared.

Dropping an existing `dev.db` in as `vector.db` works: the launcher adopts the
first account it finds rather than adding another.

## Two things worth knowing

**Vector cannot create projects.** There is no `POST /api/projects` route and no
UI for it — projects only ever came from the demo seed. A fresh install would
therefore be a dead end, since every issue needs a project. First run seeds a
single starter project (`VEC`, "Vector") to work around this. Adding real
project management is a separate change, in the web app, not the desktop shell.

**The installer is unsigned.** Windows SmartScreen will show "Windows protected
your PC" on first run; choose **More info → Run anyway**. Silencing that
properly requires an Authenticode certificate, which is a purchase, not a
config change.

## Maintenance notes

The only non-portable piece in a Next standalone bundle is `better-sqlite3`.
`prepare-server.mjs` downloads the matching prebuilt binary from upstream —
`better-sqlite3-v<ver>-electron-v<abi>-win32-x64` — which is why no compiler and
no `node-gyp` are needed to cross-build.

That constrains the Electron version: **Electron can only be upgraded to a
version whose ABI has a published better-sqlite3 prebuild.** Electron 42 (ABI
146) is the current pin. If a bump has no prebuild, the build fails loudly with
the URL it tried, rather than shipping a broken app.

The script also handles three things that otherwise fail only at runtime, on the
user's machine:

- Next externalizes native packages through symlinks under `.next/node_modules`,
  and `fs.cp` rewrites those relative links into absolute ones pointing at the
  build machine. The bundle is copied with `dereference: true`, and the build
  fails if any symlink survives.
- That leaves more than one copy of `better_sqlite3.node`, and the server may
  load through either. Every copy is replaced, and each is checked for the `MZ`
  header so a wrong-platform binary is caught at build time.
- `sharp` and its 17 MB of Linux `libvips` binaries are traced into the bundle
  even though Vector sets `images.unoptimized`. They are dropped.

Finally, the server bundle is copied into the package by an `afterPack` hook
rather than `extraResources`: electron-builder's default filtering strips
`node_modules` from extra resources, which produced an app that installed
cleanly and then could not boot. The hook verifies the file count afterwards.

## Icon

`desktop/build/icon.svg` is the source. To regenerate the `.ico` after editing:

```bash
cd desktop/build
for s in 16 24 32 48 64 128 256; do
  convert -background none -density 384 icon.svg -resize ${s}x${s} png32:icon-$s.png
done
convert icon-{16,24,32,48,64,128,256}.png icon.ico && rm icon-*.png
```

Windows needs the 256×256 entry; without it the installer is rejected.
