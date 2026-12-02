import type { PetAvatarTraits } from "@/components/avatar/types";
import Link from "next/link";
import type { CSSProperties } from "react";

import { PetPhoto } from "@/components/pets/pet-photo";
import { Tick } from "@/components/ui/option-card";
import type { Species } from "@/lib/types/common";
import { cn } from "@/lib/utils";

import { AllBetterDialog } from "./end-plan-buttons";
import type { Timeline, TimelineStop, Trend } from "./timeline-model";

/*
 * Geometry. The track runs from half a marker (14px) inside the left
 * edge to 140px short of the right one, where the 108px "All better"
 * flag stands 32px past its end. Everything on it is placed as a share
 * of that run, so one layout fits a 358px phone column and a 700px
 * desktop one.
 *
 * The model gives every stop two places: one for a narrow track and one
 * for a wide track, which has room for more full-size stops. They travel
 * as the --at and --at-wide custom properties, and the track's own width
 * picks one (a container query at 36rem), so the server never needs to
 * know the screen.
 */
const TRACK = "right-[140px] left-[14px]";
const ALONG =
  "left-[calc(14px_+_(100%_-_154px)_*_var(--at))] @xl:left-[calc(14px_+_(100%_-_154px)_*_var(--at-wide))]";
// The solid part: a full-width bar slid left until its end is at today.
const FILLED =
  "translate-x-[calc((var(--at)_-_1)_*_100%)] @xl:translate-x-[calc((var(--at-wide)_-_1)_*_100%)]";

const places = (narrow: number, wide: number) =>
  ({ "--at": narrow, "--at-wide": wide }) as CSSProperties;

const FOCUS =
  "outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid";

// Every marker is cut out of the track by a snow ring.
const MARKER =
  "size-7 shrink-0 items-center justify-center rounded-full shadow-[0_0_0_3px_var(--color-snow)]";

const LOOK: Record<TimelineStop["state"], string> = {
  done: "bg-calamansi text-ink",
  // Ringed in the ube tint: the one stop that asks for something.
  next: "bg-ube text-white shadow-[0_0_0_4px_var(--color-ube-tint)]",
  upcoming: "border-2 border-line-edge bg-snow",
  // Hollow and dashed, never red: a skipped check-in isn't a failure.
  skipped: "border-2 border-dashed border-input bg-snow",
};

// On the solid part of the track a done dot is ink, so it shows; ahead
// of today the dots are the track's own colour, a little larger.
const DOT: Record<TimelineStop["state"], string> = {
  done: "bg-ink",
  next: "bg-ube",
  upcoming: "bg-input",
  skipped: "bg-snow outline-2 outline-dashed outline-input",
};

const ARROWS: Record<Trend, string> = {
  better: "M12 19V5m-6 6 6-6 6 6",
  same: "M5 12h14m-6-6 6 6-6 6",
  worse: "M12 5v14m-6-6 6 6 6-6",
};

/** What a full-size marker shows: the trend, a tick, or a dot. */
function Glyph({ stop }: { stop: TimelineStop }) {
  if (stop.kind === "start") return <Tick className="size-4" />;
  if (stop.state === "next") {
    return <span className="size-2.5 rounded-full bg-white" />;
  }
  if (stop.state !== "done") return null;
  if (!stop.trend) return <Tick className="size-4" />;
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={ARROWS[stop.trend]} />
    </svg>
  );
}

/**
 * A stop's marker and labels: full size, or a small dot on a crowded
 * plan. A stop that is full size only on a wide track draws both, and
 * the track's width shows one.
 */
function Face({ stop, calm }: { stop: TimelineStop; calm: boolean }) {
  const full = stop.prominent
    ? "always"
    : stop.prominentWide
      ? "wide"
      : "never";
  const start = stop.kind === "start";
  return (
    <>
      {full !== "never" && (
        <span
          className={cn(
            MARKER,
            LOOK[stop.state],
            full === "wide" ? "hidden @xl:flex" : "flex",
            // The next stop pulses once, after the track has filled up to
            // today; a check-in finished a moment ago pops in. One moment
            // a load: nothing pulses beside a pop.
            stop.state === "next" &&
              !calm &&
              "animate-pulse-once [animation-delay:450ms] reduce-motion:animate-none",
            stop.fresh && "animate-pop-in reduce-motion:animate-fade-in",
          )}
        >
          <Glyph stop={stop} />
        </span>
      )}
      {full !== "always" && (
        <span
          className={cn(
            "size-7 items-center justify-center",
            full === "wide" ? "flex @xl:hidden" : "flex",
          )}
        >
          {/* Small and plain on a phone, where dots sit 10px apart; a
              little larger, with a ring, where there's room. */}
          <span
            className={cn(
              "size-1.5 rounded-full @xl:size-2.5 @xl:shadow-[0_0_0_2px_var(--color-snow)]",
              DOT[stop.state],
            )}
          />
        </span>
      )}
      {full !== "never" && (
        <span
          aria-hidden
          className={cn(
            "mt-2 flex-col",
            start ? "items-start" : "items-center",
            full === "wide" ? "hidden @xl:flex" : "flex",
          )}
        >
          <span className="font-heading text-[15px] leading-tight font-semibold text-ink tabular-nums">
            {stop.label}
          </span>
          {stop.caption && (
            <span
              className={cn(
                "text-[13px] leading-tight font-semibold",
                stop.trend === "better"
                  ? "text-calamansi-ink"
                  : stop.state === "next"
                    ? "text-ube-ink"
                    : "text-muted",
              )}
            >
              {stop.caption}
            </span>
          )}
        </span>
      )}
    </>
  );
}

/**
 * One stop: its marker on the track, and its day and caption under it.
 * A stop with somewhere to go is a link named for its state ("Day 2
 * check-in, done, better"); one that only shows carries the same name as
 * text for screen readers, so the visible labels are hidden from them.
 * The first stop's labels start at its marker's edge, so they never hang
 * off the screen.
 */
function Stop({ stop, calm }: { stop: TimelineStop; calm: boolean }) {
  const column = cn(
    "flex flex-col",
    // A dot is as wide as its marker, so neighbours never overlap.
    stop.prominent
      ? "w-[72px]"
      : stop.prominentWide
        ? "w-7 @xl:w-[72px]"
        : "w-7",
    stop.kind === "start"
      ? "items-start text-left"
      : "items-center text-center",
  );
  // A dot has no label, so hovering it names it.
  const title = stop.prominentWide ? undefined : stop.name;

  // Only a full-size stop is a link: dots are too close together to tap,
  // and every check-in is in the Journal too.
  return stop.href && stop.prominentWide ? (
    <Link
      href={stop.href}
      title={title}
      className={cn(
        column,
        "rounded-xl transition-transform duration-90 ease-out-strong active:scale-[0.96] reduce-motion:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-px",
        // Where it's drawn as a dot it's reached by keyboard only.
        !stop.prominent && "pointer-events-none @xl:pointer-events-auto",
        FOCUS,
      )}
    >
      <Face stop={stop} calm={calm} />
      <span className="sr-only">{stop.name}</span>
    </Link>
  ) : (
    <span className={column} title={title}>
      <Face stop={stop} calm={calm} />
      <span className="sr-only">{stop.name}</span>
    </span>
  );
}

/** A small flag, for the end of the track. */
function Flag({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 21V4" />
      <path d="M6 4.5h11l-2.5 4 2.5 4H6" fill="currentColor" />
    </svg>
  );
}

/**
 * The recovery plan as a healing timeline: one wide track whose length
 * is the plan's real length in days, so the gaps between check-ins show
 * time passing. The part behind today is solid calamansi and the part
 * ahead is dotted; the pet's photo stands at today. Done check-ins show
 * how the pet was doing, the next one is ube, and the flag at the end
 * opens "Mark the recovery as done?". It's an ordered list, every stop's
 * name says its state, and "Day 3 of 4" is real text.
 *
 * On load the solid part slides in from the start (500ms, once) and the
 * next stop pulses once; with reduced motion everything is simply there.
 */
export function HealingTimeline({
  timeline,
  pet,
  plan,
  className,
}: {
  timeline: Timeline;
  pet: {
    species: Species;
    coat: string;
    photoUrl?: string;
    /** The pet's avatar traits, to show its avatar when there's no photo. */
    traits?: PetAvatarTraits;
  };
  plan: { planId: string; petId: string; petName: string; saving: boolean };
  className?: string;
}) {
  const { stops, today, summary, twiceADay } = timeline;
  // A stop that just popped in is the load's one moment.
  const calm = stops.some((stop) => stop.fresh);
  const todayAt = places(today.position, today.positionWide);

  return (
    <section aria-labelledby="healing-timeline" className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="healing-timeline" className="type-section text-ink">
          Healing timeline
        </h2>
        <p className="font-heading text-[17px] font-semibold whitespace-nowrap text-ink tabular-nums">
          {summary}
        </p>
      </div>

      <div
        className={cn(
          "@container relative mt-3",
          // Twice-a-day labels carry a time and wrap onto a second line.
          twiceADay ? "h-[172px]" : "h-[152px]",
        )}
      >
        {/* The track: dotted all the way to the flag, solid up to today. */}
        <div aria-hidden className={cn("absolute top-[74px] h-2", TRACK)}>
          <svg className="absolute top-0 left-0 h-2 w-[calc(100%_+_32px)] overflow-visible">
            <line
              x1="4"
              y1="4"
              x2="100%"
              y2="4"
              stroke="var(--color-line-edge)"
              strokeWidth={5}
              strokeLinecap="round"
              strokeDasharray="0.1 11"
            />
          </svg>
          <div className="absolute inset-0 overflow-hidden rounded-full">
            <div
              className={cn(
                "size-full animate-track-fill rounded-full bg-calamansi reduce-motion:animate-none",
                FILLED,
              )}
              style={todayAt}
            />
          </div>
        </div>

        {/* Today: the pet stands on the track. Decorative; the summary
            above says the day in words. */}
        <div
          aria-hidden
          className={cn(
            "absolute top-0 flex -translate-x-1/2 flex-col items-center",
            ALONG,
          )}
          style={todayAt}
        >
          <span className="text-[13px] leading-5 font-extrabold text-ink">
            Today
          </span>
          <PetPhoto
            species={pet.species}
            coat={pet.coat}
            photoUrl={pet.photoUrl}
            traits={pet.traits}
            size={36}
            className="border-ink"
          />
          <span className="h-[18px] w-0.5 rounded-full bg-ink" />
        </div>

        {/* role: Safari drops the list role from a list with no markers. */}
        <ol role="list" aria-label="Recovery timeline">
          {stops.map((stop) => (
            <li
              key={stop.key}
              className={cn(
                "absolute top-[64px]",
                ALONG,
                // Centred on its place; the first one starts at its marker.
                stop.kind === "start"
                  ? "-translate-x-[14px]"
                  : "-translate-x-1/2",
                // The stop that matters now stays on top of its neighbours.
                stop.state === "next" && "z-10",
              )}
              style={places(stop.position, stop.positionWide)}
            >
              <Stop stop={stop} calm={calm} />
            </li>
          ))}
          <li className="absolute top-[56px] right-0">
            <AllBetterDialog
              {...plan}
              label="All better: mark the recovery as done"
              className={cn(
                "flex h-11 w-[108px] edge cursor-pointer items-center justify-center gap-1.5 rounded-full border-2 border-mango bg-mango-tint font-heading text-[15px] font-semibold whitespace-nowrap text-mango-ink [--edge:var(--color-mango-edge)] depth-1",
                FOCUS,
              )}
            >
              <Flag className="size-4 shrink-0" />
              All better
            </AllBetterDialog>
          </li>
        </ol>
      </div>
    </section>
  );
}

/*
 * The compact track's geometry: half a 24px marker inside the left edge,
 * and 40px kept on the right for the flag.
 */
const ALONG_COMPACT = "left-[calc(12px_+_(100%_-_52px)_*_var(--at))]";
const FILLED_COMPACT = "translate-x-[calc((var(--at)_-_1)_*_100%)]";

/**
 * The same healing timeline, small, for Home's recovery card: the track
 * solid up to today and dotted after, the stops drawn as on Recovery
 * (trend arrows on done check-ins, the next one ube) and the flag at the
 * end, so the plan looks the same wherever it shows. It only shows:
 * nothing in it is a link or a button (the card's button and the
 * Recovery screen do that), and every stop carries its name for screen
 * readers. No labels under it; the card says the day in words.
 */
export function HealingTrack({
  timeline,
  className,
}: {
  timeline: Timeline;
  className?: string;
}) {
  const { stops, today } = timeline;
  const todayAt = places(today.position, today.positionWide);
  return (
    <div className={cn("relative h-7", className)}>
      <div
        aria-hidden
        className="absolute top-1/2 right-[40px] left-[12px] h-1.5 -translate-y-1/2"
      >
        <svg className="absolute top-0 left-0 h-1.5 w-[calc(100%_+_28px)] overflow-visible">
          <line
            x1="3"
            y1="3"
            x2="100%"
            y2="3"
            stroke="var(--color-line-edge)"
            strokeWidth={4}
            strokeLinecap="round"
            strokeDasharray="0.1 9"
          />
        </svg>
        <div className="absolute inset-0 overflow-hidden rounded-full">
          <div
            className={cn(
              "size-full animate-track-fill rounded-full bg-calamansi reduce-motion:animate-none",
              FILLED_COMPACT,
            )}
            style={todayAt}
          />
        </div>
      </div>

      <ol role="list" aria-label="Recovery timeline">
        {stops.map((stop) => (
          <li
            key={stop.key}
            className={cn(
              "absolute top-1/2 flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center",
              ALONG_COMPACT,
              stop.state === "next" && "z-10",
            )}
            style={places(stop.position, stop.positionWide)}
          >
            {stop.prominent ? (
              <span
                aria-hidden
                className={cn(
                  "flex size-6 items-center justify-center rounded-full shadow-[0_0_0_2px_var(--color-snow)] [&_svg]:size-3.5",
                  LOOK[stop.state],
                  stop.state === "next" &&
                    "shadow-[0_0_0_3px_var(--color-ube-tint)] [&>span]:size-2",
                )}
              >
                <Glyph stop={stop} />
              </span>
            ) : (
              <span
                aria-hidden
                className={cn("size-1.5 rounded-full", DOT[stop.state])}
              />
            )}
            <span className="sr-only">{stop.name}</span>
          </li>
        ))}
      </ol>

      <Flag className="absolute top-1/2 right-0 size-5 -translate-y-1/2 text-mango-ink" />
    </div>
  );
}
