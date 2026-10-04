import { z } from "zod";

/**
 * The three urgency levels, most urgent first. There is deliberately no
 * "no vet needed" level: the lowest one still tells owners when to go.
 */
export const URGENCY_LEVELS = ["go_now", "see_vet_soon", "monitor"] as const;

export const urgencySchema = z.enum(URGENCY_LEVELS);
export type Urgency = z.infer<typeof urgencySchema>;

/** The exact labels shown to owners. Never change the wording casually. */
export const URGENCY_LABELS: Record<Urgency, string> = {
  go_now: "Go to a vet now",
  see_vet_soon: "See a vet within 24–48 hours",
  monitor: "Monitor at home and check in tomorrow",
};
