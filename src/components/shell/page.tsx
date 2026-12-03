"use client";

import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { ScreenMood } from "@/components/design/screen-mood";
import { useLambing } from "@/components/lambing/look-context";
import { Panel, PANEL_TITLE } from "@/components/lambing/panel";
import { PlaceStage } from "@/components/lambing/place-stage";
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
  /**
   * The new look only: what stands on the stage instead of the pet on
   * screen, such as a result's clip.
   */
  stage?: ReactNode;
  /** The new look only: "full" keeps Today's big pet on phones. */
  stageSize?: "full" | "short";
  /** The new look only: a link back above the title. */
  back?: { href: string; label: string };
  children?: ReactNode;
}

const COLUMN = {
  narrow: "max-w-2xl",
  wide: "max-w-5xl",
  full: "max-w-[1200px]",
} as const;

const BACK =
  "-ml-1.5 inline-flex items-center gap-1 rounded-lg font-heading text-[16px] font-semibold text-ube-ink outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid";

/**
 * A screen inside the app shell: its mood, a title (Fredoka 600, 26px on
 * phones and 32px on desktop) with the screen's main action beside it,
 * and a content column. Every screen shares one frame (1200px at most,
 * the same gutter), so the left edge never moves between places; a
 * narrower column sits at that edge rather than being re-centred. The
 * bottom padding clears the phone's bottom bar
 * inside the mood's own background, so the surface reaches the bottom of
 * the screen.
 *
 * In the new look the same screen becomes a stage and a panel: the pet
 * on screen (or `stage`) on the paper, and the title and content in the
 * white panel beside it on desktop, or the sheet under it on phones.
 */
export function Page(props: PageProps) {
  const lambing = useLambing();
  return lambing ? <LambingPage {...props} /> : <ClassicPage {...props} />;
}

function ClassicPage({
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

function LambingPage({
  mood,
  title,
  description,
  action,
  heading,
  stage,
  stageSize = "short",
  back,
  children,
}: PageProps) {
  return (
    <ScreenMood mood={mood} className="flex flex-col">
      <div className="shrink-0 lg:mr-(--stage-inset) lg:flex lg:flex-1 lg:flex-col lg:justify-center lg:pb-28">
        {stage ?? (
          <Suspense>
            <PlaceStage size={stageSize} />
          </Suspense>
        )}
      </div>
      <Panel as="section" label={title}>
        {back && (
          <Link href={back.href} className={cn(BACK, "mb-3")}>
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M15 5l-7 7 7 7" />
            </svg>
            {back.label}
          </Link>
        )}
        {heading ?? (
          <>
            <div className="flex items-start justify-between gap-3">
              <h1 className={PANEL_TITLE}>{title}</h1>
              {action && <div className="shrink-0 pt-0.5">{action}</div>}
            </div>
            {description && <p className="mt-2 type-body">{description}</p>}
          </>
        )}
        {children && <div className="mt-6">{children}</div>}
      </Panel>
    </ScreenMood>
  );
}
