"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { ScreenMood } from "@/components/design/screen-mood";
import type { ScreenMood as Mood } from "@/lib/design/moods";

/**
 * One onboarding step: its mood, a heading and a narrow column. Moving to
 * a new step puts keyboard and screen reader focus on its heading.
 */
export function StepScreen({
  mood,
  title,
  focusOnMount = true,
  children,
}: {
  mood: Mood;
  title: string;
  focusOnMount?: boolean;
  children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (focusOnMount) heading.current?.focus();
  }, [focusOnMount]);

  return (
    <ScreenMood mood={mood}>
      <div className="mx-auto w-full max-w-xl px-4 py-6 md:py-10">
        <h1
          ref={heading}
          tabIndex={-1}
          className="text-3xl font-extrabold outline-hidden"
        >
          {title}
        </h1>
        {children}
      </div>
    </ScreenMood>
  );
}
