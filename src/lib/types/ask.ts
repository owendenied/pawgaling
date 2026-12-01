import { z } from "zod";

import { dateTimeSchema, idSchema } from "./common";
import { finalizedResultFields, redFlagMatchSchema } from "./results";

/** Longest question an owner can send, in characters (the table's check). */
export const QUESTION_MAX_LENGTH = 500;

export const answerKindSchema = z.enum(["answer", "medicine", "emergency"]);
export type AnswerKind = z.infer<typeof answerKindSchema>;

/**
 * Someone was bitten: the answer also points to an Animal Bite Treatment
 * Center, whatever else it says.
 */
const bite = z.boolean();

/**
 * One answer in "Ask about {name}", after the safety finalize step. This
 * is what is saved and shown; the model's own output is stored apart.
 *
 * - `answer`: the AI answered, filtered, with the disclaimer attached.
 * - `medicine`: a medicine or dose question; the app's fixed reply, no AI.
 * - `emergency`: a red-flag rule matched the question or the answer, or
 *   the AI listed an emergency sign. The panel shows "Go to a vet now" and
 *   closes; no AI wording is shown.
 */
export const petAnswerSchema = z
  .discriminatedUnion("kind", [
    z.object({
      kind: z.literal("answer"),
      text: z.string().min(1),
      /** "See a vet if…" signs; there is always at least one. */
      watchFor: z.array(z.string().min(1)).min(1),
      /** Offer "Start a symptom check" with the question filled in. */
      suggestCheck: z.boolean(),
      bite,
      model: z.string().min(1),
      promptVersion: z.string().min(1),
      disclaimer: finalizedResultFields.disclaimer,
    }),
    z.object({
      kind: z.literal("medicine"),
      bite,
    }),
    z.object({
      kind: z.literal("emergency"),
      redFlagMatches: z.array(redFlagMatchSchema),
      /** Emergency signs the AI listed itself, filtered. */
      signs: z.array(z.string().min(1)),
      bite,
      /** Null when a rule matched the question and no AI call was made. */
      model: z.string().min(1).nullable(),
      promptVersion: z.string().min(1).nullable(),
    }),
  ])
  .superRefine((answer, ctx) => {
    if (
      answer.kind === "emergency" &&
      answer.redFlagMatches.length === 0 &&
      answer.signs.length === 0
    ) {
      ctx.addIssue({
        code: "custom",
        message: "An emergency answer names the rule or the sign",
        path: ["redFlagMatches"],
      });
    }
  });
export type PetAnswer = z.infer<typeof petAnswerSchema>;

/** An owner's question about one pet, with its finalized answer. */
export const petQuestionSchema = z.object({
  id: idSchema,
  petId: idSchema,
  /** The check it was asked from, when there was one. */
  checkId: idSchema.nullable(),
  /** The recovery plan it was asked from, when there was one. */
  planId: idSchema.nullable(),
  question: z.string().trim().min(1).max(QUESTION_MAX_LENGTH),
  answer: petAnswerSchema,
  /** "Add to vet questions": listed on the vet summary as the owner wrote it. */
  forVet: z.boolean(),
  askedAt: dateTimeSchema,
});
export type PetQuestion = z.infer<typeof petQuestionSchema>;
