"use client";

import { useEffect } from "react";

/**
 * Registers `/sw.js` in production only (in development it would serve stale
 * scripts over hot reload). `updateViaCache: "none"` makes the browser ask for a
 * fresh worker file on every visit, so an update is never held back.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch(() => undefined);
  }, []);
  return null;
}
