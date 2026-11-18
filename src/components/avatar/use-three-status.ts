"use client";

import { useEffect, useState } from "react";

import { visibleTimeout } from "./visible-timeout";

/**
 * How long a 3D pet or room gets to draw its first frame. After that the
 * drawn pet shows instead, for good, so a stalled download doesn't leave
 * an empty space and the picture never changes twice. Long enough for a
 * first visit on a slow connection; a failed load falls back at once.
 * Only visible time counts: a hidden tab draws no frames.
 */
export const SLOW_MS = 12_000;

export type ThreeStatus = "loading" | "ready" | "failed";

/**
 * Tracks a 3D drawing from loading to its first frame on screen. It fails
 * when the model can't load or draw, or when it's still loading after
 * `SLOW_MS` of visible time; a first frame that arrives after that is
 * ignored.
 *
 * @param drawing - Whether the 3D drawing is on the page (the timer only
 *   runs then, and only while the page is visible).
 * @returns The status, and the callbacks for the 3D drawing to report its
 *   first frame (`onReady`) or a failure (`onError`).
 */
export function useThreeStatus(drawing: boolean) {
  const [status, setStatus] = useState<ThreeStatus>("loading");

  useEffect(() => {
    if (!drawing || status !== "loading") return;
    return visibleTimeout(() => setStatus("failed"), SLOW_MS);
  }, [drawing, status]);

  return {
    status,
    onReady: () =>
      setStatus((current) => (current === "loading" ? "ready" : current)),
    onError: () => setStatus("failed"),
  };
}
