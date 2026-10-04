import type { ReactNode } from "react";

import { ScreenMood } from "@/components/design/screen-mood";
import type { ScreenMood as Mood } from "@/lib/design/moods";
import { cn } from "@/lib/utils";

interface PageProps {
  /** The screen's mood; see docs/design-system.md. */
  mood: Mood;
  title: string;
  /** e.g. the hand-lettered font on the journal. */
  titleClassName?: string;
  description?: string;
  children?: ReactNode;
}

/**
 * A screen inside the app shell: its mood, a heading and a content column.
 * The bottom padding clears the phone tab bar inside the mood's own
 * background, so the surface reaches the bottom of the screen.
 */
export function Page({
  mood,
  title,
  titleClassName,
  description,
  children,
}: PageProps) {
  return (
    <ScreenMood mood={mood}>
      <div className="mx-auto w-full max-w-2xl px-4 pt-6 pb-28 md:px-8 md:py-10">
        <h1 className={cn("text-3xl font-extrabold", titleClassName)}>
          {title}
        </h1>
        {description && (
          <p className="mt-1 text-lg text-muted-foreground">{description}</p>
        )}
        {children && <div className="mt-6">{children}</div>}
      </div>
    </ScreenMood>
  );
}
