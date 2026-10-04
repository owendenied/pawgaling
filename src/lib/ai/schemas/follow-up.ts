import { z } from "zod";

import { urgencySchema } from "@/lib/types/urgency";

export const trendSchema = z.enum(["better", "same", "worse"]);
export type Trend = z.infer<typeof trendSchema>;

/**
 * What the follow-up comparison must return after a check-in. The urgency
 * is re-assessed every time, so a pet that isn't improving gets escalated.
 */
export const followUpOutputSchema = z.object({
  trend: trendSchema,
  urgency: urgencySchema,
  summary: z.string().min(1),
  /** What changed since the earlier entries, one point per item. */
  observations: z.array(z.string().min(1)).min(1),
  watchFor: z.array(z.string().min(1)).min(1),
  redFlags: z.array(z.string().min(1)),
});
export type FollowUpOutput = z.infer<typeof followUpOutputSchema>;
