import { describe, expect, it } from "vitest";

import { ageInMonths, BREATH_COUNT_SECONDS, breathsPerMinute } from "./breaths";

describe("breathsPerMinute", () => {
  it("doubles a 30-second count", () => {
    expect(BREATH_COUNT_SECONDS).toBe(30);
    expect(breathsPerMinute(12)).toBe(24);
    expect(breathsPerMinute(17)).toBe(34);
  });

  it("scales other lengths and never divides by zero", () => {
    expect(breathsPerMinute(10, 15)).toBe(40);
    expect(breathsPerMinute(10, 0)).toBe(0);
  });
});

describe("ageInMonths", () => {
  const now = new Date("2026-12-02T03:00:00Z");

  it("counts whole months, not yet the one in progress", () => {
    expect(ageInMonths("2023-06-15", now)).toBe(41);
    expect(ageInMonths("2025-12-02", now)).toBe(12);
    expect(ageInMonths("2025-12-03", now)).toBe(11);
  });

  it("is never below 0", () => {
    expect(ageInMonths("2027-01-01", now)).toBe(0);
  });
});
