"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

import { enter } from "@/lib/design/motion";
import { cn } from "@/lib/utils";

import { useMoodTransition } from "./screen-mood";

/**
 * The pet's speech bubble: white, a 2px line border, a 16px radius and a
 * small tail toward the pet. It drops in with a little tilt. The pet only
 * ever says greetings, prompts and product tips here; health information
 * stays in the app's own neutral voice, never in a bubble.
 */
export function SpeechBubble({
  children,
  tail = "left",
  className,
}: {
  children: ReactNode;
  /** Which side the pet is on. */
  tail?: "left" | "bottom" | "right";
  className?: string;
}) {
  const transition = useMoodTransition("bouncy");
  return (
    <motion.div
      variants={enter.drop}
      initial="hidden"
      animate="shown"
      transition={transition}
      className={cn(
        "relative w-fit max-w-xs rounded-2xl border-2 border-line bg-snow px-4 py-3 text-[17px] leading-snug font-bold text-ink",
        className,
      )}
    >
      {children}
      <span
        aria-hidden
        className={cn(
          "absolute size-3.5 rotate-45 border-line bg-snow",
          tail === "left" &&
            "top-1/2 -left-[9px] -mt-[7px] border-b-2 border-l-2",
          tail === "right" &&
            "top-1/2 -right-[9px] -mt-[7px] border-t-2 border-r-2",
          tail === "bottom" && "-bottom-[9px] left-8 border-r-2 border-b-2",
        )}
      />
    </motion.div>
  );
}
