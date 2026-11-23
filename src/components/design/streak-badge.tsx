"use client";

import { useEffect, useRef, useState } from "react";

import { StreakIcon } from "@/components/icons/place-icons";
import { cn } from "@/lib/utils";

/**
 * The care streak, said the same way everywhere: a flame and "3-day care
 * streak" in a mango-tint pill. It counts days in a row with every dose
 * given, so it only exists while a vet's medicine is running. When the
 * number grows while the badge is on screen, the flame pulses once.
 * Never shown at zero, and a broken streak is never mentioned: a missed
 * day only gets a gentle nudge elsewhere, never a sad badge.
 */
export function StreakBadge({
  days,
  label,
  className,
}: {
  days: number;
  /**
   * What the streak counts, for screen readers, after "3 days": "of
   * doses given", "in a row with every dose given".
   */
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
        "inline-flex h-9 items-center gap-1.5 rounded-full bg-mango-tint px-3 text-[15px] font-bold text-mango-ink tabular-nums",
        className,
      )}
    >
      <StreakIcon
        key={pulse}
        aria-hidden
        strokeWidth={2.4}
        className={cn(
          "size-5",
          pulse > 0 && "animate-pulse-once reduce-motion:animate-none",
        )}
      />
      <span aria-hidden>{days}-day care streak</span>
      <span className="sr-only">
        {days} {days === 1 ? "day" : "days"} {label}
      </span>
    </span>
  );
}
