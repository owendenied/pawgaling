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
  /** One to three signs that mean the owner should see a vet sooner. */
  watchFor: z.array(z.string().min(1)).min(1).max(3),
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
