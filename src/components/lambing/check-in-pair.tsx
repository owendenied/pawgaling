"use client";

import { Pause, Play } from "lucide-react";
import { useRef, useState, type ReactNode, type RefObject } from "react";

import type { Trend } from "@/components/recovery/timeline-model";
import { cn } from "@/lib/utils";

/** One side of the pair: a day of the plan and what was filmed then. */
export interface PairSide {
  /** "Day 1", "Day 2". */
  label: string;
  /** After the label: the date on the first day, the trend on a check-in. */
  note: string | null;
  trend: Trend | null;
  video: string | null;
  photo: string | null;
}

// The check-in's caption takes its trend's tint; the words say it too.
const TINTS: Record<Trend, string> = {
  better: "bg-calamansi-tint text-calamansi-ink",
  same: "bg-white/94 text-ink",
  worse: "bg-papaya-tint text-papaya-ink",
};

function Side({
  side,
  name,
  video,
  onChange,
  children,
}: {
  side: PairSide;
  name: string;
  video: RefObject<HTMLVideoElement | null>;
  onChange: () => void;
  children?: ReactNode;
}) {
  const trend = side.trend !== null;
  return (
    <figure className="relative m-0 min-w-0">
      <div className="relative aspect-video overflow-hidden rounded-[20px] bg-ink shadow-[0_24px_50px_-30px_rgb(43_40_64/0.55)] lg:rounded-3xl">
        {side.video ? (
          <video
            ref={video}
            // The #t asks the browser to show a frame before it plays.
            src={`${side.video}#t=0.1`}
            muted
            playsInline
            preload="metadata"
            onPlay={onChange}
            onPause={onChange}
            onEnded={onChange}
            aria-label={`${name} on ${side.label}`}
            className="size-full object-cover"
          />
        ) : side.photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- a short-lived signed link
          <img
            src={side.photo}
            alt={`${name} on ${side.label}`}
            className="size-full object-cover"
          />
        ) : (
          <p className="flex size-full items-center justify-center bg-paper-deep px-3 text-center text-[14px] font-bold text-paper-muted">
            No clip from {side.label.toLowerCase()}
          </p>
        )}
        {children}
      </div>
      <figcaption
        className={cn(
          "absolute top-2.5 left-2.5 flex h-[30px] items-center gap-1.5 rounded-full px-[11px] font-heading text-[14px] font-semibold lg:top-4 lg:left-4 lg:h-9 lg:px-3.5 lg:text-[17px]",
          trend ? TINTS[side.trend!] : "bg-white/94 text-ink",
        )}
      >
        {trend ? (
          `${side.label} · ${side.note}`
        ) : (
          <>
            {side.label}
            {side.note && (
              <small className="font-sans text-[12px] font-bold text-paper-muted lg:text-[13.5px]">
                {side.note}
              </small>
            )}
          </>
        )}
      </figcaption>
    </figure>
  );
}

/**
 * Then and now on a check-in's result, in the new look: the clip that
 * started the plan beside this check-in's, large on the stage. One play
 * button runs both from the start, muted, so the change shows side by
 * side without anyone saying it. Nothing plays by itself (the results
 * mood).
 */
export function CheckInPair({
  name,
  then,
  now,
  footer,
}: {
  /** The pet's name, for the clips' labels. */
  name: string;
  then: PairSide;
  now: PairSide;
  /** Under the pair, such as deleting the check-in's files. */
  footer?: ReactNode;
}) {
  const [playing, setPlaying] = useState(false);
  const left = useRef<HTMLVideoElement>(null);
  const right = useRef<HTMLVideoElement>(null);
  const videos = () =>
    [left.current, right.current].filter(
      (video): video is HTMLVideoElement => video !== null,
    );
  const sync = () => setPlaying(videos().some((video) => !video.paused));
  const toggle = () => {
    const all = videos();
    if (all.some((video) => !video.paused)) {
      all.forEach((video) => video.pause());
      return;
    }
    all.forEach((video) => {
      video.currentTime = 0;
      void video.play().catch(() => {});
    });
  };
  const playable = Boolean(then.video || now.video);

  return (
    <section
      aria-label="Then and now"
      className="px-3 pt-1 pb-[22px] lg:mx-auto lg:w-full lg:max-w-[920px] lg:px-14 lg:py-0"
    >
      <div className="grid grid-cols-2 gap-2.5 lg:gap-5">
        <Side side={then} name={name} video={left} onChange={sync} />
        <Side side={now} name={name} video={right} onChange={sync}>
          {playable && (
            <button
              type="button"
              onClick={toggle}
              aria-label={
                playing ? "Pause both clips" : "Play both clips from the start"
              }
              className="absolute top-1/2 left-1/2 flex size-11 -translate-1/2 press items-center justify-center rounded-full bg-white/94 text-ink outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white focus-visible:outline-solid lg:size-[54px]"
            >
              {playing ? (
                <Pause aria-hidden className="size-5 fill-current" />
              ) : (
                <Play aria-hidden className="ml-0.5 size-5 fill-current" />
              )}
            </button>
          )}
        </Side>
      </div>
      {footer && (
        <div className="mt-4 flex flex-wrap gap-2 px-1 lg:px-0">{footer}</div>
      )}
    </section>
  );
}
