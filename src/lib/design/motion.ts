import type { Transition, Variants } from "motion/react";

import { MOOD_RULES, type ScreenMood } from "./moods";

/**
 * The only springs in the app: reuse these instead of tuning new ones in
 * components. `visualDuration` is how long the movement appears to take;
 * `bounce` is how much it overshoots.
 */
export const springs = {
  /** Pet's world: rewards, celebrations, playful entrances. */
  bouncy: { type: "spring", visualDuration: 0.45, bounce: 0.45 },
  /** Small UI feedback: toggles, chips, tabs. */
  snappy: { type: "spring", visualDuration: 0.25, bounce: 0.2 },
  /** Results: calm movement with no overshoot. */
  gentle: { type: "spring", visualDuration: 0.4, bounce: 0 },
} as const satisfies Record<string, Transition>;

export type SpringName = keyof typeof springs;

/**
 * Entrance animations. Like everything else they only use transform and
 * opacity, which the browser can animate without layout work.
 * Use with `initial="hidden" animate="shown"`.
 */
export const enter = {
  fadeUp: { hidden: { opacity: 0, y: 12 }, shown: { opacity: 1, y: 0 } },
  pop: { hidden: { opacity: 0, scale: 0.9 }, shown: { opacity: 1, scale: 1 } },
} as const satisfies Record<string, Variants>;

const INSTANT: Transition = { duration: 0 };

/**
 * Returns the transition a spring becomes in a mood: the pet's world plays
 * it as designed, results calm every spring to `gentle`, and an emergency
 * makes every change instant.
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
