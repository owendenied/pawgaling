import { z } from "zod";

import { triageOutputSchema } from "@/lib/ai/schemas/triage";

import { bodyRegionSchema } from "./body-regions";
import { dateTimeSchema, idSchema, storagePathSchema } from "./common";
import { mediaKindSchema, mediaSchema } from "./media";
import { enforceRedFlagRules, finalizedResultFields } from "./results";

export const checkResultSchema = z
  .object({
    ...finalizedResultFields,
    /** The triage output after the safety checks. */
    ai: triageOutputSchema.nullable(),
  })
  .superRefine(enforceRedFlagRules);
export type CheckResult = z.infer<typeof checkResultSchema>;

/**
 * The owner's yes/no answers to the urgent-sign questions, by red-flag
 * rule code (e.g. { breathing: false, seizure: true }).
 */
export const checkAnswersSchema = z
  .record(z.string().regex(/^[a-z][a-z0-9_]{1,39}$/), z.boolean())
  .refine((answers) => Object.keys(answers).length <= 50, {
    message: "Too many answers",
  });
export type CheckAnswers = z.infer<typeof checkAnswersSchema>;

export const checkStatusSchema = z.enum(["analyzing", "done", "failed"]);
export type CheckStatus = z.infer<typeof checkStatusSchema>;

/** One symptom check: what the owner gave, and the result once it's ready. */
export const symptomCheckSchema = z
  .object({
    id: idSchema,
    petId: idSchema,
    createdAt: dateTimeSchema,
    status: checkStatusSchema,
    /** Typed description; may be empty when the owner sent a voice note. */
    description: z.string().trim().max(2000),
    /** Where the owner tapped on the avatar; null if they skipped it. */
    bodyRegion: bodyRegionSchema.nullable(),
    /**
     * True if the pet bit a person. The result then also sends the owner
     * to an Animal Bite Treatment Center, not only the vet.
     */
    personBitten: z.boolean(),
    answers: checkAnswersSchema,
    media: z.array(mediaSchema),
    result: checkResultSchema.nullable(),
  })
  .refine((check) => (check.status === "done") === (check.result !== null), {
    message: "A check has a result exactly when its status is done",
    path: ["result"],
  });
export type SymptomCheck = z.infer<typeof symptomCheckSchema>;

/**
 * What the check flow sends to save a new check, after its media is
 * uploaded. The server adds the owner and checks the media paths.
 */
export const newCheckSchema = z
  .object({
    petId: idSchema,
    description: z.string().trim().max(2000),
    bodyRegion: bodyRegionSchema.nullable(),
    personBitten: z.boolean(),
    answers: checkAnswersSchema,
    media: z
      .array(
        z.object({
          kind: mediaKindSchema,
          path: storagePathSchema,
          durationSeconds: z.number().positive().max(120).nullable(),
        }),
      )
      .max(2)
      .refine(
        (media) =>
          new Set(media.map((item) => item.kind)).size === media.length,
        { message: "One file of each kind" },
      ),
  })
  // An urgent sign alone is enough: the owner goes straight to a vet.
  .refine(
    (check) =>
      check.description !== "" ||
      check.media.length > 0 ||
      Object.values(check.answers).some(Boolean),
    {
      message: "Describe what's wrong, or add a video, photo or voice note",
      path: ["description"],
    },
  );
export type NewCheck = z.infer<typeof newCheckSchema>;

/**
 * The steps a triage run reports while the owner waits: the red-flag
 * rules, reading the media, the AI call, then the safety finalize step.
 */
export const TRIAGE_STEPS = ["urgent", "media", "ai", "safety"] as const;
export type TriageStep = (typeof TRIAGE_STEPS)[number];

/** Why a triage run couldn't finish; the check stays saved for a retry. */
export const triageProblemSchema = z.enum([
  "busy",
  "timeout",
  "limit",
  "invalid",
  "error",
]);
export type TriageProblem = z.infer<typeof triageProblemSchema>;

/** One line of the triage route's stream (newline-delimited JSON). */
export const triageEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("step"), step: z.enum(TRIAGE_STEPS) }),
  z.object({ type: z.literal("done") }),
  z.object({ type: z.literal("problem"), reason: triageProblemSchema }),
]);
export type TriageEvent = z.infer<typeof triageEventSchema>;

/**
 * How long a finished check shows on the avatar when the pet has no
 * recovery plan: the "within 24–48 hours" window, plus a day.
 */
export const RECENT_CHECK_HOURS = 72;

/**
 * The check the avatar mirrors when there's no recovery plan.
 *
 * @param checks - One pet's checks, in any order.
 * @param now - The current time.
 * @returns The newest finished check from the last `RECENT_CHECK_HOURS`,
 *   or null when there is none.
 */
export function recentCheck(
  checks: readonly SymptomCheck[],
  now: Date,
): SymptomCheck | null {
  const since = now.getTime() - RECENT_CHECK_HOURS * 3_600_000;
  return (
    checks
      .filter((check) => check.result && Date.parse(check.createdAt) >= since)
      // Compare instants: saved checks are in UTC, sample ones in +08:00.
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0] ??
    null
  );
}
