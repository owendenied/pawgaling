import { z } from "zod";

/** The owner's app settings. Missing values fall back to the defaults. */
export const preferencesSchema = z.object({
  /** Small sound effects in the pet's world; never on results or emergencies. */
  soundOn: z.boolean().default(true),
  /**
   * Turns animations down even if the device doesn't ask for it. The
   * device's own reduced-motion setting is always respected as well.
   */
  reduceMotion: z.boolean().default(false),
});
export type Preferences = z.infer<typeof preferencesSchema>;

export const DEFAULT_PREFERENCES: Preferences = preferencesSchema.parse({});
