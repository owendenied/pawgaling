import { describe, expect, it } from "vitest";

import { symptomCheckSchema } from "@/lib/types/check";
import { petSchema } from "@/lib/types/pet";
import { healthRecordSchema, reminderSchema } from "@/lib/types/records";
import {
  checkInSchema,
  doseLogSchema,
  medicationSchema,
  recoveryPlanSchema,
} from "@/lib/types/recovery";

import { createMockData, MOCK_IDS } from ".";
import { manilaDate, manilaDateTime } from "./dates";

// Includes times where Manila and UTC are on different dates, a year end
// and a leap day, so the relative-date math is exercised.
const REFERENCE_TIMES = [
  "2026-10-04T02:00:00Z",
  "2026-10-04T17:30:00Z",
  "2026-12-31T20:00:00Z",
  "2028-02-29T03:00:00Z",
].map((iso) => new Date(iso));

describe.each(REFERENCE_TIMES)("mock data at %s", (now) => {
  const data = createMockData(now);

  it("matches the shared schemas", () => {
    petSchema.array().parse(data.pets);
    symptomCheckSchema.array().parse(data.checks);
    recoveryPlanSchema.array().parse(data.plans);
    checkInSchema.array().parse(data.checkIns);
    medicationSchema.array().parse(data.medications);
    doseLogSchema.array().parse(data.doseLogs);
    healthRecordSchema.array().parse(data.healthRecords);
    reminderSchema.array().parse(data.reminders);
  });

  it("only points at records that exist", () => {
    const petIds = new Set(data.pets.map((pet) => pet.id));
    const checkIds = new Set(data.checks.map((check) => check.id));
    const planIds = new Set(data.plans.map((plan) => plan.id));
    const medicationIds = new Set(data.medications.map((med) => med.id));

    for (const item of [
      ...data.checks,
      ...data.plans,
      ...data.healthRecords,
      ...data.reminders,
    ]) {
      expect(petIds).toContain(item.petId);
    }
    for (const plan of data.plans) {
      if (plan.sourceCheckId) expect(checkIds).toContain(plan.sourceCheckId);
    }
    for (const item of [...data.checkIns, ...data.medications]) {
      expect(planIds).toContain(item.planId);
    }
    for (const log of data.doseLogs) {
      expect(medicationIds).toContain(log.medicationId);
    }
  });
});

describe("mock scenario", () => {
  const data = createMockData(new Date("2026-10-04T02:00:00Z"));

  it("gives Bantay exactly one active recovery plan", () => {
    const active = data.plans.filter(
      (plan) => plan.petId === MOCK_IDS.pets.bantay && plan.status === "active",
    );
    expect(active).toHaveLength(1);
  });

  it("includes a check at every urgency level", () => {
    const levels = data.checks.map((check) => check.result?.urgency);
    expect(new Set(levels)).toEqual(
      new Set(["go_now", "see_vet_soon", "monitor"]),
    );
  });
});

describe("Manila dates", () => {
  it("uses the Manila calendar date, not UTC", () => {
    // 17:30 UTC is already 01:30 the next day in Manila.
    expect(manilaDate(new Date("2026-10-04T17:30:00Z"))).toBe("2026-10-05");
  });

  it("adds days and attaches the +08:00 offset", () => {
    const now = new Date("2026-12-31T02:00:00Z");
    expect(manilaDate(now, 1)).toBe("2027-01-01");
    expect(manilaDateTime(now, -1, "09:00")).toBe("2026-12-30T09:00:00+08:00");
  });
});
