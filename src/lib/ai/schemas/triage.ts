import { z } from "zod";

import { urgencySchema } from "@/lib/types/urgency";

/**
 * What the symptom triage call must return. Every response is parsed with
 * this schema before anything else happens; free text is never parsed.
 *
 * There is intentionally no medication or treatment field.
 */
export const triageOutputSchema = z.object({
  urgency: urgencySchema,
  /** One or two plain sentences, in the app's neutral voice. */
  summary: z.string().min(1),
  /** Why this urgency, in plain language, one point per item. */
  reasoning: z.array(z.string().min(1)).min(1),
  /** Notable moments in the clip; empty when there was no video. */
  moments: z.array(
    z.object({
      /** Position in the clip as m:ss, e.g. "0:04". */
      time: z.string().regex(/^\d+:[0-5]\d$/),
      observation: z.string().min(1),
    }),
  ),
  /** Signs that mean the owner should see a vet ("See a vet if…"). */
  watchFor: z.array(z.string().min(1)).min(1),
  followUp: z.object({
    checkInAfterHours: z.number().int().min(1).max(168),
  }),
  /** Red flags the model noticed. Rule-based checks run on top of this. */
  redFlags: z.array(z.string().min(1)),
  /**
   * The voice note, if the owner recorded one. Voice notes are handled
   * inside the triage call to save quota, so the result carries the
   * transcript (as spoken, often Taglish) and an English summary.
   */
  voiceNote: z
    .object({
      transcript: z.string().min(1),
      englishSummary: z.string().min(1),
    })
    .nullable(),
});
export type TriageOutput = z.infer<typeof triageOutputSchema>;
