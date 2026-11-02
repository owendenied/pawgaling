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
 * The title is Fredoka 28 on phones, 36 on tablets and 42 on desktop. The bottom padding
 * clears the phone's bottom bar inside the mood's own background, so the
 * surface reaches the bottom of the screen.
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
      <div className="mx-auto w-full max-w-2xl px-4 pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))] md:px-8 md:py-10 lg:pt-12">
        <h1
          className={cn(
            "text-[28px] leading-tight md:text-[36px] lg:text-[42px]",
            titleClassName,
          )}
        >
          {title}
        </h1>
        {description && (
          <p className="mt-2 text-base text-muted lg:text-lg">{description}</p>
        )}
        {children && <div className="mt-6">{children}</div>}
      </div>
    </ScreenMood>
  );
}
