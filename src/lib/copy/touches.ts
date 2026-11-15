/*
 * Pawgaling speaks English with Filipino touches: a greeting, a cheer, a
 * word for a streak. Owners who want plain English can turn the touches
 * off in Settings. Every string that changes with that setting lives
 * here, once, as a pair, so no screen hard-codes a touch.
 *
 * What never changes with the setting: the safety disclaimers (always
 * shown in both languages, from src/lib/safety/disclaimers.ts), breed
 * names such as Aspin and Puspin, and the languages a voice note accepts.
 */

/** "taglish" is English with Filipino touches, the default. */
export const LANGUAGES = ["taglish", "english"] as const;
export type Language = (typeof LANGUAGES)[number];

export const DEFAULT_LANGUAGE: Language = "taglish";

/**
 * The cookie that mirrors the setting, so pages rendered on the server
 * can follow it. It holds one of the two words above and nothing else.
 */
export const LANGUAGE_COOKIE = "pawgaling-language";

/**
 * Reads a language from a stored value.
 *
 * @param value - A cookie or setting value, possibly missing or stale.
 * @returns The language, or the default for anything it doesn't know.
 */
export function parseLanguage(value: unknown): Language {
  return LANGUAGES.find((language) => language === value) ?? DEFAULT_LANGUAGE;
}

/** The three parts of the day a greeting knows. */
export type PartOfDay = "morning" | "afternoon" | "evening";

const GREETINGS: Record<Language, Record<PartOfDay, string>> = {
  taglish: {
    morning: "Magandang umaga",
    afternoon: "Magandang hapon",
    evening: "Magandang gabi",
  },
  english: {
    morning: "Good morning",
    afternoon: "Good afternoon",
    evening: "Good evening",
  },
};

export const touches = {
  /** Home's greeting: "Magandang hapon" or "Good afternoon". */
  greeting: (language: Language, part: PartOfDay): string =>
    GREETINGS[language][part],

  /**
   * A streak, on its badge: "3 araw" ("araw" is both "sun" and "day") or
   * "3-day streak".
   */
  streak: (language: Language, days: number): string =>
    language === "taglish" ? `${days} araw` : `${days}-day streak`,

  /** The loading tip about the dose streak. */
  streakTip: (language: Language): string =>
    language === "taglish"
      ? "Mark each dose as given and your streak of araw grows."
      : "Mark each dose as given and your streak grows by a day.",

  /** The wish over a recovery plan: "Pagaling ka, Bantay!". */
  getWell: (language: Language, name: string): string =>
    language === "taglish"
      ? `Pagaling ka, ${name}!`
      : `Get well soon, ${name}!`,

  /** The cheer for a finished recovery: "Galing!". */
  allBetter: (language: Language): string =>
    language === "taglish" ? "Galing!" : "All better!",

  /** The line under that cheer. The English cheer already says "all better". */
  allBetterLine: (language: Language, name: string): string =>
    language === "taglish"
      ? `${name} is all better.`
      : `${name} is well again.`,

  /** Praise for the pet by name: "Galing, Bantay!". */
  wellDone: (language: Language, name: string): string =>
    language === "taglish" ? `Galing, ${name}!` : `Well done, ${name}!`,

  /** The Journal's title for a finished recovery. */
  recovered: (language: Language): string =>
    language === "taglish" ? "Galing! All better" : "All better!",

  /** A quick "it went through": "Sige!". */
  confirm: (language: Language): string =>
    language === "taglish" ? "Sige!" : "Done!",
} as const;
