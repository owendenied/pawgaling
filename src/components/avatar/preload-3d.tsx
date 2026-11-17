"use client";

import { useEffect } from "react";

import { canDraw3d } from "./webgl";
import { readPreferences } from "@/lib/design/preferences";

/**
 * Downloads the 3D pet's code and every pet and room model in the
 * background while the page is idle, one model per idle moment so
 * reading them never holds up a tap, so the next screen's room is ready
 * the moment it opens. It skips browsers that can't draw 3D, owners who
 * turned on the browser's data saver, and the "Simple pet" setting.
 * Renders nothing.
 */
export function Preload3d() {
  useEffect(() => {
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    if (connection?.saveData || readPreferences().simplePet || !canDraw3d()) {
      return;
    }
    let cancel = () => {};
    let stopped = false;
    const later = (run: () => void) => {
      if ("requestIdleCallback" in window) {
        // No deadline: it only runs when nothing else needs the page.
        const handle = window.requestIdleCallback(run);
        cancel = () => window.cancelIdleCallback(handle);
      } else {
        const timer = setTimeout(run, 500);
        cancel = () => clearTimeout(timer);
      }
    };
    later(() => {
      import("./three-pet-avatar")
        .then(({ MODEL_URLS, preloadModel }) => {
          const next = (index: number) => {
            if (stopped || index >= MODEL_URLS.length) return;
            preloadModel(MODEL_URLS[index]);
            later(() => next(index + 1));
          };
          next(0);
        })
        .catch(() => {
          // Each screen loads what it needs anyway.
        });
    });
    return () => {
      stopped = true;
      cancel();
    };
  }, []);
  return null;
}
