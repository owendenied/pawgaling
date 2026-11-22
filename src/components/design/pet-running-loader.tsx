"use client";

import { SeamlessLoopVideo } from "@/components/design/seamless-loop-video";
import { cn } from "@/lib/utils";

/**
 * Animated running-pet loading companion in Duolingo's crisp centered style.
 * Plays our transparent-alpha forward-stride Running Bantay loop (pauses
 * cleanly on frame 0 when reduced motion is enabled).
 */
export function PetRunningLoader({
  label = "Loading…",
  tip,
  className,
}: {
  /** Announced to screen readers and displayed below the running pet. */
  label?: string;
  /** Optional friendly companion line under the uppercase status. */
  tip?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center gap-4 py-8 text-center",
        className,
      )}
    >
      <div className="relative flex flex-col items-center justify-center">
        <SeamlessLoopVideo
          webmSrc="/landing/run-bantay.webm"
          mp4Src="/landing/run-bantay.mp4"
          ariaLabel="Bantay running"
          className="w-40 sm:w-44"
        />
        <span
          aria-hidden
          className="-mt-2 h-2.5 w-24 rounded-full bg-line/80"
        />
      </div>

      <div className="space-y-1">
        <p className="font-heading text-[15px] font-bold tracking-[0.09em] text-muted uppercase">
          {label}
        </p>
        {tip && (
          <p className="max-w-xs text-sm font-semibold text-ink-soft">{tip}</p>
        )}
      </div>
    </div>
  );
}
