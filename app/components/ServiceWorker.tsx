"use client";

import { useEffect } from "react";

export default function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
      return;
    }
    // In development, remove a worker left behind by a production build run on the same origin
    // (e.g. `pnpm start` on localhost:3000). It serves /_next/static cache-first, and dev chunks keep
    // their names when their contents change, so it would keep serving stale code and break hydration.
    navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
    caches
      ?.keys()
      .then((keys) => keys.filter((k) => k.startsWith("portfolio-")).forEach((k) => caches.delete(k)));
  }, []);
  return null;
}
