import { z } from "zod";

/**
 * What "Ask about {name}" must return for one question. There is
 * intentionally no medicine, dose, treatment, diet or diagnosis field, and
 * no urgency: a question never lowers or sets one. Emergency signs go in
 * `redFlags`, which the safety finalize step turns into "Go to a vet now".
 */
export const askOutputSchema = z.object({
  /** One to four short sentences, in the language the owner used. */
  answer: z.string().min(1).max(800),
  /**
   * Signs that mean the owner should see a vet sooner. Any number is
   * accepted: an off-topic question rightly gets none, and rejecting that
   * threw the whole answer away. The safety finalize step keeps at most
   * three and adds the neutral sign when none are left.
   */
  watchFor: z.array(z.string().min(1)),
  /** Emergency signs the owner describes; empty when there are none. */
  redFlags: z.array(z.string().min(1)),
  /** True when the owner describes a new or changed problem to check. */
  suggestCheck: z.boolean(),
  /**
   * A voice question, word for word in the language the owner used; null
   * for a typed one. The rules then run on it as on a typed question.
   */
  transcript: z.string().min(1).nullable(),
});
export type AskOutput = z.infer<typeof askOutputSchema>;
