import type { Species } from "@/lib/types/common";
import type { BreathContext, MeasurementRule } from "@/lib/types/measurements";

/**
 * The rule a breath count goes over, if any. A rule applies only to its
 * species (or both), to pets at least its minimum age, and to counts taken
 * the way its source measured them (asleep), so a count while awake or a
 * young pet's count is recorded but never compared. Over the line means
 * strictly above it.
 *
 * @param rules - The active measurement rules.
 * @param count - The pet's species, its age in months, what it was doing,
 *   and the breaths a minute.
 * @returns The first matching rule, or null.
 */
export function breathRuleFor(
  rules: readonly MeasurementRule[],
  count: {
    species: Species;
    ageMonths: number;
    context: BreathContext;
    perMinute: number;
  },
): MeasurementRule | null {
  return (
    rules.find(
      (rule) =>
        rule.kind === "breaths_per_min" &&
        (rule.species === null || rule.species === count.species) &&
        count.ageMonths >= rule.minAgeMonths &&
        rule.context === count.context &&
        count.perMinute > rule.above,
    ) ?? null
  );
}
