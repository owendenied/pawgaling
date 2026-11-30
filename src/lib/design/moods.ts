/**
 * The four moods a screen can be in. They separate screens that ask from
 * screens that tell:
 * - petWorld: Home, Recovery, the Journal, the reveal, Galing! and the
 *   landing page. Springs as designed; the pet idles.
 * - flow: guided questions (onboarding, the check's and the check-in's
 *   questions, record and plan forms, sign-in). Springs as designed.
 * - results: screens that present a result (a check's or a follow-up's
 *   result, the vet summary, Records, Settings). Every spring is gentle.
 * - emergency: emergency mode only. Still, silent, and the avatar steps
 *   aside.
 */
export const SCREEN_MOODS = [
  "petWorld",
  "flow",
  "results",
  "emergency",
] as const;
export type ScreenMood = (typeof SCREEN_MOODS)[number];

export interface MoodRules {
  /** "full" plays springs as designed, "calm" removes bounce, "none" is still. */
  motion: "full" | "calm" | "none";
  /** Whether sound effects may play (the owner's sound setting still applies). */
  sound: boolean;
  /** Whether the avatar is shown. In an emergency it steps aside. */
  avatar: boolean;
  /** Background of the screen. */
  surface: string;
}

export const MOOD_RULES: Record<ScreenMood, MoodRules> = {
  // The places sit on the canvas, so their white cards need no border;
  // a flow asks one thing on plain snow. The warm wall lives inside the
  // room scenes.
  petWorld: { motion: "full", sound: true, avatar: true, surface: "bg-canvas" },
  flow: { motion: "full", sound: true, avatar: true, surface: "bg-snow" },
  results: { motion: "calm", sound: false, avatar: true, surface: "bg-canvas" },
  emergency: {
    motion: "none",
    sound: false,
    avatar: false,
    surface: "bg-white",
  },
};
