"use client";

import { MotionConfig, type Transition } from "motion/react";
import { createContext, useContext, type ReactNode } from "react";

import { MOOD_RULES, type ScreenMood as Mood } from "@/lib/design/moods";
import { transitionForMood, type SpringName } from "@/lib/design/motion";
import { cn } from "@/lib/utils";

const ScreenMoodContext = createContext<Mood>("petWorld");

interface ScreenMoodProps {
  mood: Mood;
  className?: string;
  children: ReactNode;
}

/**
 * Sets a screen's mood: its background, how its animations behave, and
 * whether sounds and the avatar are allowed. Wrap each page in one.
 *
 * In an emergency, Motion skips every animation below this point, so the
 * screen stays still even if a component forgets to check the mood.
 */
export function ScreenMood({ mood, className, children }: ScreenMoodProps) {
  const content = (
    <div
      data-mood={mood}
      className={cn("min-h-full", MOOD_RULES[mood].surface, className)}
    >
      {children}
    </div>
  );

  return (
    <ScreenMoodContext value={mood}>
      {mood === "emergency" ? (
        <MotionConfig skipAnimations>{content}</MotionConfig>
      ) : (
        content
      )}
    </ScreenMoodContext>
  );
}

/** The mood of the nearest `<ScreenMood>`, or the pet's world outside one. */
export function useScreenMood(): Mood {
  return useContext(ScreenMoodContext);
}

/**
 * The transition for a spring preset in the current mood. Use this instead
 * of passing `springs.*` to Motion directly.
 */
export function useMoodTransition(spring: SpringName): Transition {
  return transitionForMood(useScreenMood(), spring);
}
