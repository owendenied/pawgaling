"use client";

import { useSyncExternalStore } from "react";

// The new look's desktop layout starts here (Tailwind's `lg`).
const WIDE = "(min-width: 1024px)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * Whether the screen is wide enough for the stage beside the panel. For
 * things that must exist once, such as a WebGL canvas, which can't be
 * drawn in both places and hidden with CSS. False on the server.
 */
export function useWide(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
}
