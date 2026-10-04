/**
 * The three moods a screen can be in. Pet's world is home, the journal
 * and rewards; results covers the check flow, results, records, the vet
 * summary and settings; emergency is emergency mode only.
 */
export const SCREEN_MOODS = ["petWorld", "results", "emergency"] as const;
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
  petWorld: { motion: "full", sound: true, avatar: true, surface: "bg-paper" },
  results: { motion: "calm", sound: false, avatar: true, surface: "bg-cream" },
  emergency: {
    motion: "none",
    sound: false,
    avatar: false,
    surface: "bg-white",
  },
};
