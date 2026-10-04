import { z } from "zod";

import { dateSchema } from "@/lib/types/common";

/**
 * The vet summary: written for the vet, to hand over at the clinic.
 * It describes what the owner saw; it never suggests a diagnosis.
 */
export const vetSummaryOutputSchema = z.object({
  /** A short paragraph: the pet, the problem, and how it has gone. */
  overview: z.string().min(1),
  timeline: z.array(
    z.object({
      date: dateSchema,
      event: z.string().min(1),
    }),
  ),
  /** Questions the owner may want to ask the vet. */
  questionsForVet: z.array(z.string().min(1)),
});
export type VetSummaryOutput = z.infer<typeof vetSummaryOutputSchema>;

/** The recovery recap card shown with the "Galing!" celebration. */
export const recoveryRecapOutputSchema = z.object({
  title: z.string().min(1),
  /** A short, warm story of the recovery in the app's voice. */
  story: z.string().min(1),
  highlights: z.array(z.string().min(1)).min(1),
});
export type RecoveryRecapOutput = z.infer<typeof recoveryRecapOutputSchema>;
