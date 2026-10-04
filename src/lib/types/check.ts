import { z } from "zod";

import { triageOutputSchema } from "@/lib/ai/schemas/triage";

import { bodyRegionSchema } from "./body-regions";
import { dateTimeSchema, idSchema } from "./common";
import { mediaSchema } from "./media";
import { enforceRedFlagRules, finalizedResultFields } from "./results";

export const checkResultSchema = z
  .object({
    ...finalizedResultFields,
    /** The triage output after the safety checks. */
    ai: triageOutputSchema.nullable(),
  })
  .superRefine(enforceRedFlagRules);
export type CheckResult = z.infer<typeof checkResultSchema>;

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
    media: z.array(mediaSchema),
    result: checkResultSchema.nullable(),
  })
  .refine((check) => (check.status === "done") === (check.result !== null), {
    message: "A check has a result exactly when its status is done",
    path: ["result"],
  });
export type SymptomCheck = z.infer<typeof symptomCheckSchema>;
