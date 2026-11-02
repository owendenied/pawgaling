import { z } from "zod";

import { followUpOutputSchema, trendSchema } from "@/lib/ai/schemas/follow-up";
import { recoveryRecapOutputSchema } from "@/lib/ai/schemas/writing";

import { bodyRegionSchema } from "./body-regions";
import { dateSchema, dateTimeSchema, idSchema } from "./common";
import { mediaSchema } from "./media";
import { enforceRedFlagRules, finalizedResultFields } from "./results";
import { urgencySchema } from "./urgency";

export const recoveryStatusSchema = z.enum(["active", "recovered", "stopped"]);

/**
 * A finished plan's recap for the "Galing!" celebration, after the safety
 * finalize step: the AI's words with medicine wording filtered out, the
 * model and prompt that wrote it, and the disclaimer.
 */
export const recoveryRecapSchema = z.object({
  ai: recoveryRecapOutputSchema,
  model: z.string().min(1),
  promptVersion: z.string().min(1),
  disclaimer: finalizedResultFields.disclaimer,
});
export type RecoveryRecap = z.infer<typeof recoveryRecapSchema>;

export const recoveryPlanSchema = z.object({
  id: idSchema,
  petId: idSchema,
  /** The check that started it; null when it started after a vet visit. */
  sourceCheckId: idSchema.nullable(),
  /** Short and plain, e.g. "Limping, front left leg". */
  title: z.string().trim().min(1).max(80),
  bodyRegion: bodyRegionSchema.nullable(),
  status: recoveryStatusSchema,
  /** The latest urgency; a check-in that isn't improving can raise it. */
  urgency: urgencySchema,
  /** "See a vet if…" signs from the result; check-ins ask about them. */
  watchFor: z.array(z.string().trim().min(1)).min(1).max(8),
  startedOn: dateSchema,
  endedOn: dateSchema.nullable(),
  /** Written by the server when the plan ends in recovery. */
  recap: recoveryRecapSchema.nullable(),
});
export type RecoveryPlan = z.infer<typeof recoveryPlanSchema>;

/** The quick questions asked at every check-in, next to the new clip. */
export const checkInAnswersSchema = z.object({
  /** How the owner thinks it's going since the last check-in. */
  trend: trendSchema,
  eating: z.enum(["normal", "less", "not_eating"]),
  energy: z.enum(["normal", "lower", "very_low"]),
  /** Whether the owner noticed any of the plan's "See a vet if…" signs. */
  watchSeen: z.boolean(),
});
export type CheckInAnswers = z.infer<typeof checkInAnswersSchema>;

export const checkInResultSchema = z
  .object({
    ...finalizedResultFields,
    /** The follow-up comparison after the safety checks. */
    ai: followUpOutputSchema.nullable(),
  })
  .superRefine(enforceRedFlagRules);
export type CheckInResult = z.infer<typeof checkInResultSchema>;

/** A scheduled follow-up during a recovery plan. */
export const checkInSchema = z.object({
  id: idSchema,
  planId: idSchema,
  dueAt: dateTimeSchema,
  completedAt: dateTimeSchema.nullable(),
  answers: checkInAnswersSchema.nullable(),
  notes: z.string().trim().max(1000).nullable(),
  media: z.array(mediaSchema),
  result: checkInResultSchema.nullable(),
});
export type CheckIn = z.infer<typeof checkInSchema>;

export type CheckInStatus = "done" | "upcoming" | "missed";

/**
 * Works out a check-in's status at a given time. A missed check-in only
 * ever leads to a gentle nudge, never a sad avatar.
 *
 * @param checkIn - The check-in.
 * @param now - The current time.
 * @returns "done" once completed, "missed" after its due time, else "upcoming".
 */
export function checkInStatus(checkIn: CheckIn, now: Date): CheckInStatus {
  if (checkIn.completedAt !== null) return "done";
  return new Date(checkIn.dueAt) < now ? "missed" : "upcoming";
}

/**
 * A medicine exactly as the vet prescribed it, typed in by the owner.
 * Pawgaling only records and reminds; it never suggests a medicine or dose.
 */
export const medicationSchema = z.object({
  id: idSchema,
  planId: idSchema,
  /** Exactly as written on the prescription. */
  name: z.string().trim().min(1).max(80),
  /** Exactly as written on the prescription. */
  instructions: z.string().trim().min(1).max(300),
  /** Local times (Asia/Manila) to remind the owner, e.g. ["08:00", "20:00"]. */
  doseTimes: z
    .array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/))
    .min(1)
    .max(6),
  startOn: dateSchema,
  endOn: dateSchema.nullable(),
});
export type Medication = z.infer<typeof medicationSchema>;

/** A dose the owner marked as given, for the medication streak. */
export const doseLogSchema = z.object({
  id: idSchema,
  medicationId: idSchema,
  scheduledFor: dateTimeSchema,
  givenAt: dateTimeSchema,
});
export type DoseLog = z.infer<typeof doseLogSchema>;
