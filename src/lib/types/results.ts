import { z } from "zod";

import { DISCLAIMER_EN, DISCLAIMER_FIL } from "@/lib/safety/disclaimers";

import { idSchema } from "./common";
import { urgencySchema, type Urgency } from "./urgency";

/** A vet-reviewed red-flag rule that matched the owner's input or the AI output. */
export const redFlagMatchSchema = z.object({
  ruleId: idSchema,
  /** The rule's own message, shown on the emergency screen. */
  message: z.string().min(1),
});
export type RedFlagMatch = z.infer<typeof redFlagMatchSchema>;

/**
 * Fields every AI result has after the safety finalize step (red-flag
 * checks, medication filter, disclaimer attached, then saved). This is what the UI reads; the
 * raw AI response is stored separately. Each result schema adds an `ai`
 * field with its pipeline's output, null when no AI call was made.
 */
export const finalizedResultFields = {
  /** The urgency shown to the owner, after the red-flag rules. */
  urgency: urgencySchema,
  redFlagMatches: z.array(redFlagMatchSchema),
  /** The model that answered (null when no AI call was made). */
  model: z.string().min(1).nullable(),
  promptVersion: z.string().min(1).nullable(),
  /** Attached by the finalize step, word for word; shown on every result. */
  disclaimer: z.object({
    en: z.literal(DISCLAIMER_EN),
    fil: z.literal(DISCLAIMER_FIL),
  }),
};

interface FinalizedResult {
  urgency: Urgency;
  redFlagMatches: readonly RedFlagMatch[];
  ai: unknown;
}

/**
 * Puts the red-flag override into the data itself, for use with
 * `superRefine` on every finalized result schema:
 * - any red-flag match means the final urgency is `go_now`
 * - `ai` may only be null when a red flag matched before the AI call
 *
 * @param result - The parsed result.
 * @param ctx - Zod's refinement context, used to report issues.
 */
export function enforceRedFlagRules(
  result: FinalizedResult,
  ctx: z.RefinementCtx,
): void {
  if (result.redFlagMatches.length > 0 && result.urgency !== "go_now") {
    ctx.addIssue({
      code: "custom",
      message: "A red-flag match always means go_now",
      path: ["urgency"],
    });
  }
  if (result.ai === null && result.redFlagMatches.length === 0) {
    ctx.addIssue({
      code: "custom",
      message: "Only a red-flag match may skip the AI call",
      path: ["ai"],
    });
  }
}
