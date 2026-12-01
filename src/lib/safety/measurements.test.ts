import { describe, expect, it } from "vitest";

import { createMockMeasurementRules } from "@/lib/mock/measurement-rules";

import { breathRuleFor } from "./measurements";

const rules = createMockMeasurementRules();
const adultDog = { species: "dog", ageMonths: 36, context: "asleep" } as const;

describe("breathRuleFor", () => {
  it("matches a sleeping count above the line for the pet's species", () => {
    expect(breathRuleFor(rules, { ...adultDog, perMinute: 34 })?.code).toBe(
      "sleeping_breaths_dog",
    );
    expect(
      breathRuleFor(rules, {
        species: "cat",
        ageMonths: 60,
        context: "asleep",
        perMinute: 40,
      })?.code,
    ).toBe("sleeping_breaths_cat");
  });

  it("leaves a count at or under the line alone", () => {
    expect(breathRuleFor(rules, { ...adultDog, perMinute: 30 })).toBeNull();
    expect(breathRuleFor(rules, { ...adultDog, perMinute: 18 })).toBeNull();
  });

  it("never compares a count taken awake or resting, or a young pet's", () => {
    expect(
      breathRuleFor(rules, { ...adultDog, context: "resting", perMinute: 60 }),
    ).toBeNull();
    expect(
      breathRuleFor(rules, { ...adultDog, context: "awake", perMinute: 60 }),
    ).toBeNull();
    expect(
      breathRuleFor(rules, { ...adultDog, ageMonths: 6, perMinute: 60 }),
    ).toBeNull();
  });

  it("only ever raises the urgency to see a vet soon, with a source", () => {
    for (const rule of rules) {
      expect(rule.urgency).toBe("see_vet_soon");
      expect(rule.source.length).toBeGreaterThan(20);
      expect(rule.vetReviewed).toBe(false);
    }
  });
});
