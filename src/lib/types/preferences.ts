import { z } from "zod";

import { DEFAULT_LANGUAGE, LANGUAGES } from "@/lib/copy/touches";

/** The owner's app settings. Missing values fall back to the defaults. */
export const preferencesSchema = z.object({
  /** Small sound effects in the pet's world; never on results or emergencies. */
  soundOn: z.boolean().default(true),
  /**
   * Turns animations down even if the device doesn't ask for it. The
   * device's own reduced-motion setting is always respected as well.
   */
  reduceMotion: z.boolean().default(false),
  /**
   * "taglish" is English with Filipino touches (greetings and cheers such
   * as "Magandang umaga" and "Galing!"); "english" shows them in plain
   * English. Safety disclaimers are always shown in both languages.
   */
  language: z.enum(LANGUAGES).default(DEFAULT_LANGUAGE),
});
export type Preferences = z.infer<typeof preferencesSchema>;

export const DEFAULT_PREFERENCES: Preferences = preferencesSchema.parse({});
