"use client";

import {
  Minus,
  Pause,
  Play,
  TrendingDown,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { useRef, useState, type RefObject } from "react";

import { useLambing } from "@/components/lambing/look-context";
import { PANEL_SECTION } from "@/components/lambing/panel";
import { Button } from "@/components/ui/button";
import {
  CHIP,
  CHIP_IDLE,
  CHIP_INTERACTIVE,
  CHIP_PICKED,
} from "@/components/ui/chip";
import { cn } from "@/lib/utils";

import type { Trend } from "./timeline-model";

/** One side of the comparison: a stop on the plan, with its clip if any. */
export interface ComparedStop {
  key: string;
  /** "Day 1", or a check-in's day label such as "Day 2". */
  label: string;
  trend: Trend | null;
  /** The clip's link, or null when that stop has no clip. */
  url: string | null;
}

// Icon, label and color together, never color alone.
const TRENDS: Record<
  Trend,
  { icon: LucideIcon; label: string; className: string }
> = {
  better: {
    icon: TrendingUp,
    label: "Better",
    className: "bg-calamansi-tint text-calamansi-ink",
  },
  same: {
    icon: Minus,
    label: "About the same",
    className: "bg-cloud text-ink",
  },
  worse: {
    icon: TrendingDown,
    label: "Worse",
    className: "bg-papaya-tint text-papaya-ink",
  },
};

function TrendChip({ trend }: { trend: Trend }) {
  const { icon: Icon, label, className } = TRENDS[trend];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-extrabold",
        className,
      )}
    >
      <Icon aria-hidden className="size-4" />
      {label}
    </span>
  );
}

function Clip({
  stop,
  name,
  video,
  onPlaying,
  framed = false,
}: {
  stop: ComparedStop;
  name: string;
  video: RefObject<HTMLVideoElement | null>;
  onPlaying: () => void;
  /** The new look: the day as a chip over the clip's corner. */
  framed?: boolean;
}) {
  if (framed) {
    const trend = stop.trend ? TRENDS[stop.trend] : null;
    return (
      <figure className="relative aspect-[4/3] min-w-0 overflow-hidden rounded-2xl bg-ink">
        {stop.url ? (
          <video
            ref={video}
            src={`${stop.url}#t=0.1`}
            muted
            playsInline
            preload="metadata"
            onPlay={onPlaying}
            onPause={onPlaying}
            onEnded={onPlaying}
            aria-label={`${name} on ${stop.label}`}
            className="size-full object-cover"
          />
        ) : (
          <p className="flex size-full items-center justify-center bg-paper px-3 text-center text-[14px] font-bold text-paper-muted">
            No clip from {stop.label.toLowerCase()}
          </p>
        )}
        <figcaption
          className={cn(
            "absolute top-2 left-2 inline-flex h-[26px] items-center gap-1 rounded-lg px-2 text-[12.5px] font-extrabold",
            trend ? trend.className : "bg-white/92 text-ink",
          )}
        >
          {trend && <trend.icon aria-hidden className="size-3.5" />}
          {trend ? `${stop.label} · ${trend.label}` : stop.label}
        </figcaption>
      </figure>
    );
  }
  return (
    <figure className="flex min-w-0 flex-col gap-2">
      <figcaption className="flex flex-wrap items-center justify-between gap-2">
        <span className="type-option text-ink">{stop.label}</span>
        {stop.trend && <TrendChip trend={stop.trend} />}
      </figcaption>
      {stop.url ? (
        <video
          ref={video}
          // The #t asks the browser to show a frame before it plays.
          src={`${stop.url}#t=0.1`}
          muted
          playsInline
          preload="metadata"
          onPlay={onPlaying}
          onPause={onPlaying}
          onEnded={onPlaying}
          aria-label={`${name} on ${stop.label}`}
          className="aspect-video w-full rounded-2xl bg-ink object-contain"
        />
      ) : (
        <p className="flex aspect-video w-full items-center justify-center rounded-2xl bg-cloud px-4 text-center type-body text-muted">
          No clip from {stop.label.toLowerCase()}
        </p>
      )}
    </figure>
  );
}

/**
 * Then and now: the clip from the day the plan started beside a finished
 * check-in's clip, with one button that plays both from the start, so the
 * change shows without anyone saying it. The newest check-in is picked
 * first; others are one tap away. Clips play muted, since two soundtracks
 * at once help no one. Nothing plays by itself (the results mood).
 */
export function ThenAndNow({
  name,
  start,
  checkIns,
  className,
}: {
  /** The pet's name, for the clips' labels. */
  name: string;
  start: ComparedStop;
  /** Finished check-ins, oldest first. */
  checkIns: readonly ComparedStop[];
  className?: string;
}) {
  const lambing = useLambing() !== null;
  const [pickedKey, setPickedKey] = useState(checkIns.at(-1)?.key);
  const [playing, setPlaying] = useState(false);
  const left = useRef<HTMLVideoElement>(null);
  const right = useRef<HTMLVideoElement>(null);
  const picked =
    checkIns.find((stop) => stop.key === pickedKey) ?? checkIns.at(-1);
  if (!picked) return null;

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

  return (
    <section
      aria-labelledby="then-and-now"
      className={cn("@container", className)}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2
          id="then-and-now"
          className={lambing ? PANEL_SECTION : "type-section text-ink"}
        >
          Then and now
        </h2>
        {lambing && (start.url || picked.url) && (
          <button
            type="button"
            onClick={toggle}
            className="shrink-0 rounded-md text-[14px] font-extrabold text-ube-ink underline decoration-ube-tint-edge decoration-2 underline-offset-4 outline-hidden hover:decoration-ube-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
          >
            {playing ? "Pause both" : "Play both"}
          </button>
        )}
      </div>
      {!lambing && (
        <p className="mt-1 type-body">
          {start.label} beside a check-in, so you can see the change.
        </p>
      )}

      {checkIns.length > 1 && (
        <div
          role="group"
          aria-label="Check-in to compare"
          className="mt-4 flex flex-wrap gap-2"
        >
          {checkIns.map((stop) => (
            <button
              key={stop.key}
              type="button"
              aria-pressed={stop.key === picked.key}
              onClick={() => {
                videos().forEach((video) => video.pause());
                setPickedKey(stop.key);
              }}
              className={cn(
                CHIP,
                CHIP_INTERACTIVE,
                stop.key === picked.key ? CHIP_PICKED : CHIP_IDLE,
              )}
            >
              {stop.label}
            </button>
          ))}
        </div>
      )}

      <div
        className={cn(
          "grid",
          lambing ? "mt-3.5 grid-cols-2 gap-2.5" : "mt-4 gap-4 @lg:grid-cols-2",
        )}
      >
        <Clip
          stop={start}
          name={name}
          video={left}
          onPlaying={sync}
          framed={lambing}
        />
        <Clip
          key={picked.key}
          stop={picked}
          name={name}
          video={right}
          onPlaying={sync}
          framed={lambing}
        />
      </div>

      {!lambing && (start.url || picked.url) && (
        <Button variant="secondary" className="mt-4" onClick={toggle}>
          {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
          {playing ? "Pause both" : "Play both"}
        </Button>
      )}
    </section>
  );
}
