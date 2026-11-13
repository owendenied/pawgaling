"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import { Araw } from "./reward-art";

/**
 * A streak: the araw sun and a number in a mango-tint pill, "3 araw"
 * ("araw" is both "sun" and "day"). When the number grows while the
 * badge is on screen, the sun pulses once. Never shown at zero, and a
 * broken streak is never mentioned: a missed day only gets a gentle nudge
 * elsewhere, never a sad badge.
 */
export function StreakBadge({
  days,
  label,
  className,
}: {
  days: number;
  /** What the streak counts, for screen readers: "days of doses given". */
  label: string;
  className?: string;
}) {
  const previous = useRef(days);
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    if (days > previous.current) {
      // A new key replays the one-off pulse animation.
      const frame = requestAnimationFrame(() => setPulse((count) => count + 1));
      previous.current = days;
      return () => cancelAnimationFrame(frame);
    }
    previous.current = days;
  }, [days]);

  if (days <= 0) return null;
  return (
    <span
      className={cn(
        "inline-flex h-10 items-center gap-1.5 rounded-full border-2 border-mango bg-mango-tint pr-3.5 pl-1.5 font-heading text-[17px] font-bold text-mango-ink tabular-nums",
        className,
      )}
    >
      <Araw
        key={pulse}
        className={cn(
          "size-7",
          pulse > 0 && "animate-pulse-once reduce-motion:animate-none",
        )}
      />
      <span aria-hidden>{days} araw</span>
      <span className="sr-only">
        {days} {label}
      </span>
    </span>
  );
}
