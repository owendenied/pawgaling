import type { Transition, Variants } from "motion/react";

import { MOOD_RULES, type ScreenMood } from "./moods";

/**
 * The only springs in the app: reuse these instead of tuning new ones in
 * components. `visualDuration` is how long the movement appears to take;
 * `bounce` is how much it overshoots.
 */
export const springs = {
  /** Small UI feedback: an option picked, a chip, the switch knob. */
  snappy: { type: "spring", visualDuration: 0.2, bounce: 0.15 },
  /** Things that pop in: a completed node, a stat tile, a badge. */
  bouncy: { type: "spring", visualDuration: 0.4, bounce: 0.4 },
  /** Content moving between steps, and everything on results screens. */
  gentle: { type: "spring", visualDuration: 0.35, bounce: 0 },
  /** The big moments: the reveal, the trophy, a streak growing. */
  celebrate: { type: "spring", visualDuration: 0.6, bounce: 0.55 },
} as const satisfies Record<string, Transition>;

export type SpringName = keyof typeof springs;

/**
 * Entrance animations. Like everything else they only use transform and
 * opacity, which the browser can animate without layout work. Nothing
 * starts from scale(0): pops begin at 0.9.
 * Use with `initial="hidden" animate="shown"` (and `exit="gone"` where a
 * preset has one).
 */
export const enter = {
  /** Cards and rows arriving. */
  fadeUp: { hidden: { opacity: 0, y: 12 }, shown: { opacity: 1, y: 0 } },
  /** Badges, ticks and tiles. */
  pop: { hidden: { opacity: 0, scale: 0.9 }, shown: { opacity: 1, scale: 1 } },
  /** A flow's next question, arriving from the side the owner is heading. */
  stepIn: {
    hidden: { opacity: 0, x: 24 },
    shown: { opacity: 1, x: 0 },
    gone: { opacity: 0, x: -24 },
  },
  /** The flow footer's confirmation, rising from below. */
  banner: { hidden: { y: "100%" }, shown: { y: 0 }, gone: { y: "100%" } },
  /** Speech bubbles, dropping in with a little tilt. */
  drop: {
    hidden: { opacity: 0, y: -16, rotate: -4 },
    shown: { opacity: 1, y: 0, rotate: 0 },
  },
} as const satisfies Record<string, Variants>;

/** Lists stagger by 40ms per item, and stop growing after six items. */
export const STAGGER_SECONDS = 0.04;
const STAGGER_CAP = 6;

/**
 * The delay before a list item enters.
 *
 * @param index - The item's place in the list, from 0.
 * @returns Seconds to wait; the seventh item onwards waits as long as the sixth.
 */
export function staggerDelay(index: number): number {
  return Math.min(Math.max(index, 0), STAGGER_CAP - 1) * STAGGER_SECONDS;
}

const INSTANT: Transition = { duration: 0 };

/**
 * Returns the transition a spring becomes in a mood: the pet's world and
 * flows play it as designed, results calm every spring to `gentle`, and
 * an emergency makes every change instant.
 *
 * @param mood - The screen's mood.
 * @param spring - The spring the component asks for.
 * @returns The transition to pass to Motion.
 */
export function transitionForMood(
  mood: ScreenMood,
  spring: SpringName,
): Transition {
  switch (MOOD_RULES[mood].motion) {
    case "full":
      return springs[spring];
    case "calm":
      return springs.gentle;
    case "none":
      return INSTANT;
  }
}
