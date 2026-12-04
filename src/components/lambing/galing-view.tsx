import { CalendarDays, Check, Pill } from "lucide-react";
import Link from "next/link";

import { ResultDisclaimer } from "@/components/check/result-disclaimer";
import { Confetti } from "@/components/design/confetti";
import { ScreenMood } from "@/components/design/screen-mood";
import { buttonVariants } from "@/components/ui/button";
import { StatTile } from "@/components/ui/stat-tile";
import { cn } from "@/lib/utils";

import { Panel, PANEL_SECTION, PANEL_TITLE } from "./panel";
import { DotList } from "./panel-parts";
import { PlaceStage } from "./place-stage";

/**
 * The new look's Galing!: the pet cheers in front of the word, confetti
 * falls once, and the panel holds what the recovery took (days, check-ins,
 * doses) and its recap with the disclaimer built in. With reduced motion
 * there's no confetti and the pet holds still; the headline carries the
 * moment.
 */
export function GalingView({
  petId,
  petName,
  cheer,
  headline,
  days,
  checkIns,
  doses,
  planTitle,
  dates,
  recap,
  closing,
}: {
  petId: string;
  petName: string;
  /** The word behind the pet: "Galing!" or "All better!". */
  cheer: string;
  /** "Bantay is all better." */
  headline: string;
  days: number;
  checkIns: number;
  /** Null when the plan had no medicines. */
  doses: number | null;
  planTitle: string;
  /** "Tuesday, December 1, 2026 to Friday, December 4, 2026". */
  dates: string;
  /** The finalized recap, when one was written. */
  recap: {
    story: string;
    highlights: readonly string[];
    disclaimer: { en: string; fil: string };
  } | null;
  /** The send-off: praise and "see a vet if anything comes back". */
  closing: string;
}) {
  return (
    <ScreenMood mood="petWorld" className="flex flex-col">
      <div className="shrink-0 lg:mr-(--stage-inset) lg:flex lg:flex-1 lg:flex-col lg:justify-center lg:pb-28">
        <PlaceStage size="medium" mast={cheer} celebrate />
      </div>
      <Confetti />
      <Panel as="section" labelledBy="galing-title">
        <h1 id="galing-title" className={PANEL_TITLE}>
          {headline}
        </h1>
        <div
          className={cn(
            "mt-5 grid gap-2.5",
            doses === null ? "grid-cols-2" : "grid-cols-3",
          )}
        >
          <StatTile
            label="Days"
            value={days}
            tone="mango"
            icon={<CalendarDays strokeWidth={2.4} />}
          />
          <StatTile
            label="Check-ins"
            value={checkIns}
            tone="calamansi"
            icon={<Check strokeWidth={2.8} />}
            delay={0.15}
          />
          {doses !== null && (
            <StatTile
              label="Doses"
              value={doses}
              tone="ube"
              icon={<Pill strokeWidth={2.4} />}
              delay={0.3}
            />
          )}
        </div>

        <hr className="my-7 h-[1.5px] border-0 bg-paper-line" />

        <h2 className={PANEL_SECTION}>
          {petName}&apos;s recovery: {planTitle}
        </h2>
        <p className="mt-1 text-[14px] font-bold text-paper-muted">{dates}</p>
        {recap && (
          <>
            <p className="mt-4 text-[16px] leading-[1.55] text-ink-soft">
              {recap.story}
            </p>
            <DotList items={recap.highlights} />
          </>
        )}
        <p className="mt-4 text-[16px] leading-[1.55] text-ink">{closing}</p>
        {recap && (
          <div className="mt-5">
            <ResultDisclaimer boxed disclaimer={recap.disclaimer} />
          </div>
        )}

        <div className="mt-6 flex flex-col gap-2.5">
          <Link
            href={`/home?pet=${petId}`}
            className={buttonVariants({ size: "lg", className: "w-full" })}
          >
            Back to {petName}
          </Link>
          <Link
            href={`/journal?pet=${petId}`}
            className={buttonVariants({
              variant: "secondary",
              size: "lg",
              className: "w-full",
            })}
          >
            See {petName}&apos;s story
          </Link>
        </div>
      </Panel>
    </ScreenMood>
  );
}
