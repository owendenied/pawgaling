import type { ReactNode } from "react";

import { ScreenMood } from "@/components/design/screen-mood";
import type { ScreenMood as Mood } from "@/lib/design/moods";

interface PageProps {
  /** The screen's mood; see docs/design-system.md. */
  mood: Mood;
  title: string;
  /** Only when it says something the title doesn't. */
  description?: string;
  /** The screen's one main action, on the same line as the title. */
  action?: ReactNode;
  /** Wider column for screens with a side rail on desktop. */
  wide?: boolean;
  children?: ReactNode;
}

/**
 * A screen inside the app shell: its mood, a title (Fredoka 600, 26px on
 * phones and 32px on desktop) with the screen's main action beside it,
 * and a content column. The bottom padding clears the phone's bottom bar
 * inside the mood's own background, so the surface reaches the bottom of
 * the screen.
 */
export function Page({
  mood,
  title,
  description,
  action,
  wide = false,
  children,
}: PageProps) {
  return (
    <ScreenMood mood={mood}>
      <div
        className={
          wide
            ? "mx-auto w-full max-w-5xl px-4 pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))] md:px-8 md:py-10"
            : "mx-auto w-full max-w-2xl px-4 pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))] md:px-8 md:py-10"
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <h1 className="type-title text-ink">{title}</h1>
          {action}
        </div>
        {description && <p className="mt-2 type-body">{description}</p>}
        {children && <div className="mt-6">{children}</div>}
      </div>
    </ScreenMood>
  );
}
