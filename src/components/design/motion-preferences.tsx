"use client";

import { MotionConfig } from "motion/react";
import { useEffect, type ReactNode } from "react";

import { usePreferences } from "@/lib/design/preferences";

/**
 * Applies reduced motion to every animation inside. The device's setting
 * is always followed ("user"); the in-app setting can turn motion down
 * further ("always"). Motion reads it from MotionConfig; CSS reads the
 * `data-reduce-motion` attribute this puts on <html>, through the
 * `reduce-motion:` variant in globals.css.
 */
export function MotionPreferences({ children }: { children: ReactNode }) {
  const { reduceMotion } = usePreferences();

  useEffect(() => {
    const root = document.documentElement;
    root.toggleAttribute("data-reduce-motion", reduceMotion);
    return () => root.removeAttribute("data-reduce-motion");
  }, [reduceMotion]);

  return (
    <MotionConfig reducedMotion={reduceMotion ? "always" : "user"}>
      {children}
    </MotionConfig>
  );
}
