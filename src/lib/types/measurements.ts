import { z } from "zod";

import { speciesSchema } from "./common";

/** What the pet was doing while its breaths were counted. */
export const breathContextSchema = z.enum(["asleep", "resting", "awake"]);
export type BreathContext = z.infer<typeof breathContextSchema>;

export const measurementKindSchema = z.enum([
  "energy_level",
  "appetite_level",
  "breaths_per_min",
]);
export type MeasurementKind = z.infer<typeof measurementKindSchema>;

/**
 * The daily check's two answers, with the same options as a check-in so
 * the pet looks the same for the same answer.
 */
export const dailyCheckSchema = z.object({
  energy: z.enum(["normal", "lower", "very_low"]),
  eating: z.enum(["normal", "less", "not_eating"]),
});
export type DailyCheck = z.infer<typeof dailyCheckSchema>;

/** How a daily answer is stored: 2 normal, 1 lower or less, 0 the lowest. */
export const DAILY_LEVELS = {
  energy: { normal: 2, lower: 1, very_low: 0 },
  eating: { normal: 2, less: 1, not_eating: 0 },
} as const;

/**
 * A threshold for a measurement, as data with its published source (see
 * docs/safety.md). It can only raise the urgency to see_vet_soon.
 */
export const measurementRuleSchema = z.object({
  id: z.string(),
  code: z.string(),
  kind: measurementKindSchema,
  species: speciesSchema.nullable(),
  minAgeMonths: z.number().int().min(0),
  context: breathContextSchema.nullable(),
  above: z.number(),
  urgency: z.literal("see_vet_soon"),
  message: z.string().min(1),
  source: z.string().min(1),
  vetReviewed: z.boolean(),
});
export type MeasurementRule = z.infer<typeof measurementRuleSchema>;
