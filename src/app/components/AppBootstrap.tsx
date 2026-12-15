"use client";

import { useEffect } from "react";
import { readSettings } from "../lib/settings";

export function AppBootstrap() {
  useEffect(() => {
    document.documentElement.dataset.theme = readSettings().theme;
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js").catch((error: unknown) => {
        console.error("MITRA AI service worker registration failed:", error);
      });
    }
  }, []);

  return null;
}
