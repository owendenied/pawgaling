"use client";

import { Pause, Play } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";

import type { TriageOutput } from "@/lib/ai/schemas/triage";
import { cn } from "@/lib/utils";

/** "0:04" → 4. */
function secondsOf(time: string): number {
  const [minutes, seconds] = time.split(":").map(Number);
  return minutes * 60 + seconds;
}

/** 4.2 → "0:04". */
function clock(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/**
 * A result's clip in the new look, framed large on the stage: a play
 * button and the time over the film, a scrub bar under it with the
 * moments the AI pointed out as dots, and the moments themselves, each of
 * which plays the clip from there. The moment being shown lights up.
 *
 * The scrub bar is a native range input, so the keyboard and screen
 * readers can move through the clip too; the dots on it are decoration.
 */
export function ResultFilm({
  url,
  moments,
  durationSeconds,
  name,
  title,
  meta,
  footer,
}: {
  /** A signed link to the clip. */
  url: string;
  moments: TriageOutput["moments"];
  /** The clip's length, when known, until the browser reads it. */
  durationSeconds: number | null;
  name: string;
  /** "Bantay's clip". */
  title: string;
  /** "Tue, Dec 1, 5:30 PM · 0:08". */
  meta: string;
  /** Under the moments, such as deleting the clip. */
  footer?: ReactNode;
}) {
  const player = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(durationSeconds ?? 0);

  // A moment past the end shows the last frame.
  const at = (moment: { time: string }) =>
    duration > 0
      ? Math.min(secondsOf(moment.time), Math.max(0, duration - 0.1))
      : secondsOf(moment.time);
  const shown = moments.findLast((moment) => at(moment) <= time + 0.05);

  function seek(to: number, play: boolean) {
    const video = player.current;
    if (!video) return;
    video.currentTime = to;
    setTime(to);
    // Playing can be refused (e.g. data saver); the seek still shows it.
    if (play) void video.play().catch(() => {});
  }

  function toggle() {
    const video = player.current;
    if (!video) return;
    if (video.paused) void video.play().catch(() => {});
    else video.pause();
  }

  const progress = duration > 0 ? (time / duration) * 100 : 0;

  return (
    <section aria-label={title} className="w-full">
      <div className="flex items-baseline gap-2.5 px-6 pb-3.5 lg:px-0 lg:pb-4">
        <h2 className="font-heading text-[18px] font-semibold text-ink">
          {title}
        </h2>
        <p className="text-[14px] font-bold text-paper-muted tabular-nums">
          {meta}
        </p>
      </div>

      <div className="relative mx-3 aspect-video overflow-hidden rounded-3xl bg-ink shadow-[0_24px_50px_-28px_rgb(43_40_64/0.55)] lg:mx-0">
        <video
          ref={player}
          // The #t asks the browser to show a frame before it plays.
          src={`${url}#t=0.1`}
          playsInline
          preload="metadata"
          aria-label={`Your video of ${name}`}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
          onLoadedMetadata={(event) => {
            const length = event.currentTarget.duration;
            if (Number.isFinite(length)) setDuration(length);
          }}
          onClick={toggle}
          className="size-full cursor-pointer object-cover"
        />
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Pause the clip" : "Play the clip"}
          className="absolute bottom-3.5 left-3.5 flex size-[46px] press items-center justify-center rounded-full bg-white/92 text-ink outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white focus-visible:outline-solid"
        >
          {playing ? (
            <Pause aria-hidden className="size-5 fill-current" />
          ) : (
            <Play aria-hidden className="ml-0.5 size-5 fill-current" />
          )}
        </button>
        <p
          aria-hidden
          className="absolute right-3.5 bottom-[18px] text-[13px] font-extrabold text-white tabular-nums [text-shadow:0_1px_4px_rgb(0_0_0/0.5)]"
        >
          {clock(time)} / {clock(duration)}
        </p>
      </div>

      <div className="relative mx-6 mt-3.5 h-3.5 lg:mx-0">
        <input
          type="range"
          min={0}
          max={duration || 1}
          step={0.1}
          value={time}
          onChange={(event) => seek(Number(event.target.value), false)}
          aria-label="Position in the clip"
          aria-valuetext={`${clock(time)} of ${clock(duration)}`}
          style={{
            background: `linear-gradient(90deg, var(--color-ink) ${progress}%, var(--color-paper-line) ${progress}%)`,
          }}
          className="absolute inset-x-0 top-1/2 h-1.5 w-full -translate-y-1/2 cursor-pointer appearance-none rounded-full outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid [&::-moz-range-thumb]:size-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-ink [&::-webkit-slider-thumb]:size-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-ink"
        />
        {duration > 0 &&
          moments.map((moment) => (
            <span
              key={moment.time}
              aria-hidden
              style={{ left: `${(at(moment) / duration) * 100}%` }}
              className="pointer-events-none absolute top-1/2 size-3.5 -translate-1/2 rounded-full bg-papaya shadow-[0_0_0_3px_var(--color-paper)]"
            />
          ))}
      </div>

      {moments.length > 0 && (
        <ul className="mt-4 grid gap-2.5 px-5 lg:grid-cols-2 lg:gap-4 lg:px-0">
          {moments.map((moment) => {
            const on = moment === shown;
            return (
              <li key={moment.time}>
                <button
                  type="button"
                  onClick={() => seek(at(moment), true)}
                  className="-m-1.5 flex w-full items-start gap-3 rounded-2xl p-1.5 text-left outline-hidden hover:bg-paper-deep/50 focus-visible:outline-3 focus-visible:outline-ube focus-visible:outline-solid"
                >
                  {/* Read out first, so the name still holds the words shown. */}
                  <span className="sr-only">Play from </span>
                  <time
                    className={cn(
                      "h-[30px] min-w-12 shrink-0 rounded-[9px] px-2 text-center text-[13px] leading-[30px] font-extrabold tabular-nums",
                      on ? "bg-papaya text-ink" : "bg-ink text-white",
                    )}
                  >
                    {moment.time}
                  </time>
                  <span className="pt-1 text-[15px] leading-[1.45] text-ink-soft">
                    {moment.observation}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {footer && <div className="mt-4 px-5 lg:px-0">{footer}</div>}
    </section>
  );
}
