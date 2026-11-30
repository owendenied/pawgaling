import type { ReactNode } from "react";

import { ScreenMood } from "@/components/design/screen-mood";
import type { ScreenMood as Mood } from "@/lib/design/moods";
import { cn } from "@/lib/utils";

interface PageProps {
  /** The screen's mood; see docs/design-system.md. */
  mood: Mood;
  title: string;
  /** Only when it says something the title doesn't. */
  description?: string;
  /** The screen's one main action, on the same line as the title. */
  action?: ReactNode;
  /**
   * The screen's own heading block, in place of the title row, for a
   * screen whose title shares its line with more than one action. It
   * must render the page's `<h1>`.
   */
  heading?: ReactNode;
  /**
   * A wider column for screens with a side rail on desktop: `true` is
   * 1024px; "full" fills the space beside the sidebar, up to 1200px.
   */
  wide?: boolean | "full";
  children?: ReactNode;
}

const COLUMN = {
  narrow: "max-w-2xl",
  wide: "max-w-5xl",
  full: "max-w-[1200px]",
} as const;

/**
 * A screen inside the app shell: its mood, a title (Fredoka 600, 26px on
 * phones and 32px on desktop) with the screen's main action beside it,
 * and a content column. Every screen shares one frame (1200px at most,
 * the same gutter), so the left edge never moves between places; a
 * narrower column sits at that edge rather than being re-centred. The
 * bottom padding clears the phone's bottom bar
 * inside the mood's own background, so the surface reaches the bottom of
 * the screen.
 */
export function Page({
  mood,
  title,
  description,
  action,
  heading,
  wide = false,
  children,
}: PageProps) {
  const column = wide === "full" ? "full" : wide ? "wide" : "narrow";
  return (
    <ScreenMood mood={mood}>
      <div className="mx-auto w-full max-w-[1200px] px-4 pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))] md:px-8 md:pt-8 lg:py-10">
        <div className={cn("w-full", COLUMN[column])}>
          {heading ?? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                <h1 className="type-title text-ink">{title}</h1>
                {action}
              </div>
              {description && <p className="mt-2 type-body">{description}</p>}
            </>
          )}
          {children && <div className="mt-6">{children}</div>}
        </div>
      </div>
    </ScreenMood>
  );
}
