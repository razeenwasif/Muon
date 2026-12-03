"use client";

import { useEffect } from "react";

// Marks the page when it runs inside Muon's macOS desktop app, so globals.css
// can make room for the traffic lights over the hidden title bar.
export function DesktopFlag() {
  useEffect(() => {
    const ua = navigator.userAgent;
    if (ua.includes("Electron") && ua.includes("Macintosh")) {
      document.documentElement.dataset.desktop = "mac";
    }
  }, []);
  return null;
}
