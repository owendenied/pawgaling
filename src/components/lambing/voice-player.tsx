"use client";

import { Pause, Play } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";

// 0:06 from seconds.
const clock = (seconds: number) => {
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};

const BARS =
  "bg-[repeating-linear-gradient(90deg,currentColor_0_3px,transparent_3px_7px)]";

/**
 * The owner's voice note on paper: one play button, the note as bars that
 * fill with ink as it plays, and its length. The bars are decoration; the
 * button names what it plays.
 *
 * @param seconds - The length when the file doesn't say (a fresh
 *   recording often doesn't until it has played).
 * @param end - Something after the length, such as a remove button.
 */
export function VoicePlayer({
  url,
  seconds,
  end,
}: {
  url: string;
  seconds?: number;
  end?: ReactNode;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  function toggle() {
    const element = audio.current;
    if (!element) return;
    if (element.paused) void element.play().catch(() => {});
    else element.pause();
  }

  const length = duration > 0 ? duration : (seconds ?? 0);
  const progress = length > 0 ? Math.min((time / length) * 100, 100) : 0;

  return (
    <div className="mt-3 flex items-center gap-3 rounded-2xl bg-paper px-3 py-2.5">
      <audio
        ref={audio}
        src={url}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setTime(0);
        }}
        onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => {
          const length = event.currentTarget.duration;
          if (Number.isFinite(length)) setDuration(length);
        }}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Pause your voice note" : "Play your voice note"}
        className="flex size-10 shrink-0 press items-center justify-center rounded-full bg-ink text-white outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
      >
        {playing ? (
          <Pause aria-hidden className="size-4 fill-current" />
        ) : (
          <Play aria-hidden className="ml-0.5 size-4 fill-current" />
        )}
      </button>
      <span aria-hidden className="relative h-[26px] flex-1">
        <span className={`absolute inset-0 text-paper-faint/70 ${BARS}`} />
        <span
          className={`absolute inset-y-0 left-0 text-ink ${BARS}`}
          style={{ width: `${progress}%` }}
        />
      </span>
      <span className="shrink-0 text-[13px] font-extrabold text-paper-muted tabular-nums">
        {clock(playing || time > 0 ? time : length)}
      </span>
      {end}
    </div>
  );
}
