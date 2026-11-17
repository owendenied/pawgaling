"use client";

import { useEffect } from "react";

/**
 * Registers the app's service worker on every visit (production only, so
 * the dev server never serves stale files). It keeps the 3D models, so
 * rooms draw at once on later visits, and shows reminders when push is
 * on.
 * Registering asks nothing of the owner. Renders nothing.
 */
export function ServiceWorker() {
  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !("serviceWorker" in navigator)
    ) {
      return;
    }
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch(() => {
        // Without it, rooms load from the network as before.
      });
  }, []);
  return null;
}
