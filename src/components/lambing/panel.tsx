import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * The one white surface beside the pet: a sheet under the stage on
 * phones (with a grip, reaching the bottom of the screen and clearing
 * the dock), a panel docked to the right on desktop that scrolls on its
 * own. The shell centres its top row and dock on the stage beside it
 * through `data-stage-panel` (see globals.css).
 *
 * Everything inside sits straight on the white: rows and hairlines,
 * never cards inside it.
 */
export function Panel({
  label,
  labelledBy,
  as: Tag = "aside",
  className,
  children,
}: {
  /** The panel's name for screen readers, when no heading names it. */
  label?: string;
  /** The id of the heading that names the panel. */
  labelledBy?: string;
  /** "aside" beside a page's own heading; "section" when it holds it. */
  as?: "aside" | "section";
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tag
      data-stage-panel
      aria-label={label}
      aria-labelledby={labelledBy}
      className={cn(
        "relative z-20 -mt-2 flex-1 rounded-t-[30px] bg-snow px-5 pt-3 pb-[calc(7rem+env(safe-area-inset-bottom))] shadow-[0_-18px_40px_-22px_rgb(43_40_64/0.4)]",
        "lg:fixed lg:top-4 lg:right-4 lg:bottom-4 lg:mt-0 lg:w-[452px] lg:flex-none lg:overflow-y-auto lg:overscroll-contain lg:rounded-[32px] lg:px-8 lg:pt-7 lg:pb-8 lg:shadow-[0_34px_70px_-30px_rgb(43_40_64/0.35)]",
        "emergency:shadow-none",
        className,
      )}
    >
      <span
        aria-hidden
        className="mx-auto mb-3.5 block h-[5px] w-10 rounded-full bg-paper-line lg:hidden"
      />
      {children}
    </Tag>
  );
}

/** A place's title in the panel: Fredoka 30/34. */
export const PANEL_TITLE =
  "font-heading text-[30px] leading-[1.08] font-semibold tracking-[-0.01em] text-ink lg:text-[34px]";

/** A section heading inside the panel: Fredoka 20. */
export const PANEL_SECTION =
  "font-heading text-[20px] leading-[1.2] font-semibold text-ink";
