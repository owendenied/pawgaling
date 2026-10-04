"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

import { usePreferences } from "@/lib/design/preferences";

/**
 * Applies reduced motion to every Motion animation inside. The device's
 * setting is always followed ("user"); the in-app setting can turn motion
 * down further ("always").
 */
export function MotionPreferences({ children }: { children: ReactNode }) {
  const { reduceMotion } = usePreferences();
  return (
    <MotionConfig reducedMotion={reduceMotion ? "always" : "user"}>
      {children}
    </MotionConfig>
  );
}
