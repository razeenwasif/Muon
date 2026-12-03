// Renders the desktop app icon (build/icon.png, 1024×1024) from Muon's mark,
// concept G "Speed", on the macOS icon grid: an 824px tile centred with 100px
// of margin. electron-builder turns the PNG into .icns.
//
// Usage: node desktop/scripts/render-icon.mjs

import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const desktopDir = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const sharp = require(require.resolve("sharp", { paths: [path.resolve(desktopDir, "..")] }));

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <g transform="translate(100 100) scale(8.24)">
    <rect width="100" height="100" rx="22.5" fill="#000000"/>
    <rect x="0.4" y="0.4" width="99.2" height="99.2" rx="22.1" fill="none" stroke="#2a2c31" stroke-width="0.8"/>
    <circle cx="56" cy="44" r="27" fill="#f7f8f8"/>
    <path d="M28.35 51.85L36.84 43.36M35.5 64.5L43.98 56.02M48.15 71.65L56.64 63.16" stroke="#000000" stroke-width="5.5" stroke-linecap="round"/>
    <path d="M9.97 70.23L25.52 54.68M11.45 88.55L32.67 67.33M32.6 87.2L45.32 74.48" stroke="#f7f8f8" stroke-width="5.5" stroke-linecap="round" opacity="0.5"/>
  </g>
</svg>`;

const out = path.join(desktopDir, "build", "icon.png");
fs.mkdirSync(path.dirname(out), { recursive: true });
await sharp(Buffer.from(svg)).png().toFile(out);
console.log(`Wrote ${path.relative(process.cwd(), out)}`);
