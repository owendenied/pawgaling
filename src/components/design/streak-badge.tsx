"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { useMoodTransition } from "@/components/design/screen-mood";
import { useLanguage } from "@/lib/copy/language-provider";
import { cn } from "@/lib/utils";

import { Araw } from "./reward-art";

/**
 * The care streak: the araw sun ("araw" is both "sun" and "day") and the
 * days in a row with every dose given: "3 araw", or "3-day streak" with
 * Filipino touches off. A white pill with a sun that sits a little proud
 * of its left edge. When the number grows while it's on screen, the old
 * number rolls up and away as the new one rolls in, and the sun's rays
 * turn one step. It belongs to the pet's world (Home's room and the
 * recovery plan), never to a result. Never shown at zero, and a broken
 * streak is never mentioned: a missed day only gets a gentle nudge
 * elsewhere.
 */
export function StreakBadge({
  days,
  label,
  sentence,
  className,
}: {
  /**
   * Says the streak as a sentence on a mango pill instead ("Doses given
   * 3 days in a row"), for a panel where a bare number would be unclear.
   */
  sentence?: string;
  days: number;
  /**
   * What the streak counts, for screen readers, after "3 days": "of
   * doses given", "in a row with every dose given".
   */
  label: string;
  className?: string;
}) {
  const language = useLanguage();
  const roll = useMoodTransition("snappy");
  const previous = useRef(days);
  // Each growth turns the rays one step (45°), and only then.
  const [turns, setTurns] = useState(0);

  useEffect(() => {
    if (days > previous.current) {
      const frame = requestAnimationFrame(() => setTurns((count) => count + 1));
      previous.current = days;
      return () => cancelAnimationFrame(frame);
    }
    previous.current = days;
  }, [days]);

  if (days <= 0) return null;
  if (sentence) {
    return (
      <p className={className}>
        <span className="inline-flex h-[34px] items-center gap-2 rounded-full bg-mango-tint pr-3 pl-1.5 text-[14px] font-extrabold text-mango-ink">
          <span
            aria-hidden
            className="flex size-6 items-center justify-center rounded-full bg-mango font-heading text-[13px] font-semibold text-ink tabular-nums"
          >
            {days}
          </span>
          {sentence}
        </span>
      </p>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex h-10 items-center gap-1.5 rounded-full border-2 border-mango-tint bg-snow pr-3.5 pl-1 font-heading text-mango-ink",
        className,
      )}
    >
      <motion.span
        aria-hidden
        animate={{ rotate: turns * 45 }}
        transition={roll}
        className="-my-1 -ml-1 inline-flex"
      >
        <Araw className="size-9" />
      </motion.span>
      <span aria-hidden className="relative inline-flex h-6 overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={days}
            initial={{ y: "100%", opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "-100%", opacity: 0 }}
            transition={roll}
            className="text-[20px] leading-6 font-bold tabular-nums"
          >
            {days}
          </motion.span>
        </AnimatePresence>
      </span>
      {/* "3 araw", or "3-day streak": the hyphen hugs the number. */}
      <span
        aria-hidden
        className={cn(
          "text-[15px] font-semibold",
          language !== "taglish" && "-ml-1.5",
        )}
      >
        {language === "taglish" ? "araw" : "-day streak"}
      </span>
      <span className="sr-only">
        {days} {days === 1 ? "day" : "days"} {label}
      </span>
    </span>
  );
}
