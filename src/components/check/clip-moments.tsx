"use client";

import { Play } from "lucide-react";
import { useRef } from "react";

import type { TriageOutput } from "@/lib/ai/schemas/triage";

/** "0:04" → 4. */
function secondsOf(time: string): number {
  const [minutes, seconds] = time.split(":").map(Number);
  return minutes * 60 + seconds;
}

/**
 * The owner's clip with the moments the AI pointed out. Each moment shows
 * a still frame from that point in the clip and plays it from there.
 */
export function ClipMoments({
  url,
  moments,
  durationSeconds,
  name,
}: {
  /** A signed link to the clip. */
  url: string;
  moments: TriageOutput["moments"];
  /** The clip's length, when known; a moment past the end shows the last frame. */
  durationSeconds: number | null;
  name: string;
}) {
  const player = useRef<HTMLVideoElement>(null);

  function playFrom(at: number) {
    const video = player.current;
    if (!video) return;
    video.currentTime = at;
    // Playing can be refused (e.g. data saver); the seek still shows the moment.
    void video.play().catch(() => {});
  }

  return (
    <div className="flex flex-col gap-3">
      <video
        ref={player}
        src={url}
        controls
        playsInline
        preload="metadata"
        aria-label={`Your video of ${name}`}
        className="aspect-video w-full rounded-card bg-ink object-contain"
      />
      {moments.length > 0 && (
        <ul className="flex flex-col gap-2">
          {moments.map((moment) => {
            const at =
              durationSeconds === null
                ? secondsOf(moment.time)
                : Math.min(
                    secondsOf(moment.time),
                    Math.max(0, durationSeconds - 0.1),
                  );
            return (
              <li key={moment.time}>
                <button
                  type="button"
                  onClick={() => playFrom(at)}
                  aria-label={`Play from ${moment.time}: ${moment.observation}`}
                  className="flex w-full items-start gap-3 rounded-2xl text-left outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
                >
                  {/* The #t fragment makes the browser show the frame at that time. */}
                  <video
                    src={`${url}#t=${at}`}
                    muted
                    playsInline
                    preload="metadata"
                    aria-hidden
                    tabIndex={-1}
                    className="pointer-events-none aspect-video w-28 shrink-0 rounded-xl bg-ink object-cover"
                  />
                  <span className="flex flex-col items-start gap-1.5 type-body">
                    <span className="inline-flex h-7 items-center gap-1 rounded-full border-2 border-line bg-cloud px-2.5 text-sm font-extrabold text-ink tabular-nums">
                      <Play aria-hidden className="size-3.5 shrink-0" />
                      {moment.time}
                    </span>
                    {moment.observation}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
