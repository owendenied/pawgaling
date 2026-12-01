"use client";

import { useEffect, useRef, useState } from "react";

/** How many bars the meter draws. */
const BAR_COUNT = 24;

/** A silent bar keeps a sliver of height, so the meter reads as a meter. */
const MIN_LEVEL = 0.08;

/**
 * Turns one frame of an analyser's frequency data into bar heights.
 * Speech sits in the lower bins, so the top third (mostly hiss) is left
 * out, and the DC bin is skipped. A square root lifts quiet speech so the
 * bars move for a normal voice.
 *
 * @param data - `AnalyserNode.getByteFrequencyData` output, 0–255 per bin.
 * @param bars - How many heights to return.
 * @returns One height per bar, from MIN_LEVEL to 1.
 */
export function barLevels(
  data: ArrayLike<number>,
  bars: number = BAR_COUNT,
): number[] {
  const usable = Math.max(bars, Math.floor((data.length * 2) / 3));
  const perBar = usable / bars;
  return Array.from({ length: bars }, (_, bar) => {
    const from = Math.floor(bar * perBar) + 1;
    const to = Math.max(from + 1, Math.floor((bar + 1) * perBar) + 1);
    let sum = 0;
    let count = 0;
    for (let bin = from; bin < to && bin < data.length; bin += 1) {
      sum += data[bin];
      count += 1;
    }
    const level = count > 0 ? sum / count / 255 : 0;
    return Math.max(MIN_LEVEL, Math.min(1, Math.sqrt(level)));
  });
}

/**
 * @param ms - A duration in milliseconds.
 * @returns It as m:ss, e.g. "0:07".
 */
export function formatElapsed(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// The OS setting or the app's own "Reduce motion" (see globals.css).
function motionIsReduced(): boolean {
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.querySelector("[data-reduce-motion]") !== null
  );
}

/**
 * A live meter of the owner's voice while a voice note records, with how
 * long it has run. It reads the microphone stream that is already open,
 * through the browser's own audio analyser (no library), and moves the
 * bars with transforms only. With reduced motion, a still dot replaces
 * the bars and the timer keeps counting.
 */
export function VoiceLevels({
  stream,
  startedAt,
  limitMs,
}: {
  /** The microphone stream the recorder is using. */
  stream: MediaStream;
  /** When recording started, from `Date.now()`. */
  startedAt: number;
  /** When the recorder stops on its own. */
  limitMs: number;
}) {
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(
      () => setElapsed(Date.now() - startedAt),
      250,
    );
    return () => window.clearInterval(timer);
  }, [startedAt]);

  useEffect(() => {
    if (motionIsReduced() || typeof window.AudioContext !== "function") return;
    const context = new window.AudioContext();
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.7;
    source.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    let frame = 0;
    const draw = () => {
      analyser.getByteFrequencyData(data);
      barLevels(data).forEach((level, index) => {
        const bar = bars.current[index];
        if (bar) bar.style.transform = `scaleY(${level.toFixed(3)})`;
      });
      frame = window.requestAnimationFrame(draw);
    };
    frame = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(frame);
      source.disconnect();
      void context.close();
    };
  }, [stream]);

  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <span
        aria-hidden
        className="flex h-8 min-w-0 flex-1 items-center gap-[3px] reduce-motion:hidden"
      >
        {Array.from({ length: BAR_COUNT }, (_, index) => (
          <span
            key={index}
            ref={(bar) => {
              bars.current[index] = bar;
            }}
            style={{ transform: `scaleY(${MIN_LEVEL})` }}
            className="h-full w-1 shrink-0 rounded-full bg-ube"
          />
        ))}
      </span>
      <span
        aria-hidden
        className="hidden size-3 shrink-0 rounded-full bg-ube reduce-motion:block"
      />
      <span className="shrink-0 font-bold tabular-nums">
        {formatElapsed(elapsed)}
        <span className="font-normal text-muted">
          {" "}
          / {formatElapsed(limitMs)}
        </span>
      </span>
    </div>
  );
}
