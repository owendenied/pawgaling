import { z } from "zod";

import { trendSchema } from "@/lib/ai/schemas/follow-up";
import { vetSummaryOutputSchema } from "@/lib/ai/schemas/writing";

import { bodyRegionSchema } from "./body-regions";
import { dateSchema, dateTimeSchema } from "./common";
import { petSchema } from "./pet";
import { recordKindSchema } from "./records";
import { checkInAnswersSchema, recoveryStatusSchema } from "./recovery";
import { urgencySchema } from "./urgency";

/*
 * A vet summary: everything the vet needs from a pet's records, in plain
 * text. The owner's page, the shared page and the PDF all render this one
 * shape, and a share link saves it as it was, so it holds no ids, file
 * paths or anything about the owner.
 */

export const summaryCheckSchema = z.object({
  at: dateTimeSchema,
  urgency: urgencySchema,
  /** The owner's words: the voice note's English summary, or what they typed. */
  ownerWords: z.string().nullable(),
  bodyRegion: bodyRegionSchema.nullable(),
  personBitten: z.boolean(),
  /** Messages of the red-flag rules that matched. */
  redFlags: z.array(z.string()),
  /** The finalized AI summary; null when a red flag skipped the AI. */
  summary: z.string().nullable(),
  /** What the AI noticed in the clip, e.g. at "0:04". */
  moments: z.array(z.object({ time: z.string(), observation: z.string() })),
  watchFor: z.array(z.string()),
});
export type SummaryCheck = z.infer<typeof summaryCheckSchema>;

export const summaryMedicationSchema = z.object({
  /** Exactly as the owner typed it from the prescription. */
  name: z.string(),
  instructions: z.string(),
  startOn: dateSchema,
  endOn: dateSchema.nullable(),
  /** Doses due so far, from the prescription's times. */
  dosesDue: z.number().int().min(0),
  dosesGiven: z.number().int().min(0),
  lastGivenAt: dateTimeSchema.nullable(),
});
export type SummaryMedication = z.infer<typeof summaryMedicationSchema>;

export const summaryRecoverySchema = z.object({
  title: z.string(),
  status: recoveryStatusSchema,
  urgency: urgencySchema,
  startedOn: dateSchema,
  endedOn: dateSchema.nullable(),
  checkIns: z
    .array(
      z.object({
        at: dateTimeSchema,
        trend: trendSchema.nullable(),
        eating: checkInAnswersSchema.shape.eating.nullable(),
        energy: checkInAnswersSchema.shape.energy.nullable(),
      }),
    )
    .max(30),
  medications: z.array(summaryMedicationSchema).max(20),
});
export type SummaryRecovery = z.infer<typeof summaryRecoverySchema>;

/** The written part, as the owner last saved it. */
export const summaryWrittenSchema = vetSummaryOutputSchema.extend({
  /** The model that drafted it; null when the owner wrote it all. */
  model: z.string().nullable(),
  /** True once the owner changed the AI's draft. */
  edited: z.boolean(),
});
export type SummaryWritten = z.infer<typeof summaryWrittenSchema>;

export const vetSummarySchema = z.object({
  preparedAt: dateTimeSchema,
  pet: petSchema.pick({
    name: true,
    species: true,
    breed: true,
    isMixedBreed: true,
    birthDate: true,
    sex: true,
    weightKg: true,
  }),
  /** Newest first. */
  checks: z.array(summaryCheckSchema).max(10),
  /** Newest first. */
  recovery: z.array(summaryRecoverySchema).max(10),
  /** Vaccines, deworming and vet visits, newest first. */
  records: z
    .array(
      z.object({
        kind: recordKindSchema,
        name: z.string(),
        givenOn: dateSchema,
        nextDueOn: dateSchema.nullable(),
      }),
    )
    .max(50),
  written: summaryWrittenSchema.nullable(),
  /**
   * Questions the owner added from "Ask about {name}", in their own
   * words, oldest first. Links shared before there were any have none.
   */
  ownerQuestions: z.array(z.string().min(1)).max(20).default([]),
});
export type VetSummary = z.infer<typeof vetSummarySchema>;

/**
 * The written part as the owner saves it, with limits so a summary stays
 * something a vet can read at a glance.
 */
export const writtenInputSchema = z.object({
  overview: z.string().trim().min(1).max(1500),
  timeline: z
    .array(
      z.object({
        date: dateSchema,
        event: z.string().trim().min(1).max(200),
      }),
    )
    .max(20),
  questionsForVet: z.array(z.string().trim().min(1).max(200)).max(10),
});
export type WrittenInput = z.infer<typeof writtenInputSchema>;
