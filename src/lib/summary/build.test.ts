import { describe, expect, it } from "vitest";

import { createMockData, MOCK_IDS } from "@/lib/mock";
import type { SymptomCheck } from "@/lib/types/check";
import type { Medication } from "@/lib/types/recovery";
import { vetSummarySchema } from "@/lib/types/summary";

import { buildVetSummary, dosesDue } from "./build";

// 10:00 AM in Manila.
const NOW = new Date("2026-10-30T10:00:00+08:00");
const data = createMockData(NOW);
const bantay = data.pets.find((pet) => pet.id === MOCK_IDS.pets.bantay)!;

function input(overrides: Partial<Parameters<typeof buildVetSummary>[0]> = {}) {
  return {
    pet: bantay,
    checks: data.checks.filter((check) => check.petId === bantay.id),
    recovery: {
      plans: data.plans,
      checkIns: data.checkIns,
      medications: data.medications,
      doseLogs: data.doseLogs,
    },
    records: data.healthRecords.filter((record) => record.petId === bantay.id),
    written: null,
    ...overrides,
  };
}

describe("buildVetSummary", () => {
  it("puts the sample pet's records together in the shared shape", () => {
    const summary = buildVetSummary(input(), NOW);
    expect(() => vetSummarySchema.parse(summary)).not.toThrow();
    expect(summary.pet).toMatchObject({ name: "Bantay", species: "dog" });
    expect(summary.preparedAt).toBe(NOW.toISOString());
  });

  it("lists finalized checks newest first, with urgency and video moments", () => {
    const { checks } = buildVetSummary(input(), NOW);
    expect(checks.map((check) => check.urgency)).toEqual([
      "see_vet_soon",
      "go_now",
    ]);
    expect(checks[0].moments.length).toBeGreaterThan(0);
    // A red flag skipped the AI on the older check.
    expect(checks[1]).toMatchObject({ summary: null, moments: [] });
    expect(checks[1].redFlags.length).toBeGreaterThan(0);
  });

  it("keeps at most 5 checks from the last 90 days, plus the one it was opened from", () => {
    const [sample] = input().checks;
    const checks: SymptomCheck[] = Array.from({ length: 7 }, (_, index) => ({
      ...sample,
      id: `00000000-0000-4000-8000-00000000000${index}`,
      createdAt: new Date(NOW.getTime() - index * 86_400_000).toISOString(),
    }));
    const old = {
      ...sample,
      id: "00000000-0000-4000-8000-000000000099",
      createdAt: "2026-01-01T09:00:00+08:00",
    };
    expect(
      buildVetSummary(input({ checks: [...checks, old] }), NOW).checks,
    ).toHaveLength(5);
    const opened = buildVetSummary(
      input({ checks: [...checks, old], focusCheckId: old.id }),
      NOW,
    ).checks;
    expect(opened).toHaveLength(5);
    expect(opened.at(-1)?.at).toBe(old.createdAt);
  });

  it("shows the recovery with completed check-ins and doses", () => {
    const [recovery] = buildVetSummary(input(), NOW).recovery;
    expect(recovery.title).toBe("Limping, back left leg");
    expect(recovery.checkIns.every((checkIn) => checkIn.at)).toBe(true);
    expect(recovery.medications[0]).toMatchObject({
      dosesGiven: 1,
      dosesDue: 2,
    });
  });

  it("leaves out recoveries that ended more than 90 days ago", () => {
    const [plan] = data.plans;
    const ended = {
      ...plan,
      status: "recovered" as const,
      startedOn: "2026-05-01",
      endedOn: "2026-05-20",
    };
    expect(
      buildVetSummary(
        input({ recovery: { ...input().recovery, plans: [ended] } }),
        NOW,
      ).recovery,
    ).toEqual([]);
  });

  it("lists health records newest first", () => {
    const { records } = buildVetSummary(input(), NOW);
    expect(records.map((record) => record.givenOn)).toEqual(
      records
        .map((record) => record.givenOn)
        .toSorted()
        .reverse(),
    );
  });
});

describe("dosesDue", () => {
  const medication: Medication = {
    id: "00000000-0000-4000-8000-000000000001",
    planId: "00000000-0000-4000-8000-000000000002",
    name: "Medicine",
    instructions: "As the vet wrote",
    doseTimes: ["08:00", "20:00"],
    startOn: "2026-10-29",
    endOn: null,
  };

  it("counts each dose time up to now, in Manila time", () => {
    // Yesterday 8:00 and 20:00, today 8:00; today's 20:00 isn't due yet.
    expect(dosesDue(medication, NOW)).toBe(3);
  });

  it("stops at the last day of the prescription", () => {
    expect(dosesDue({ ...medication, endOn: "2026-10-29" }, NOW)).toBe(2);
  });

  it("counts nothing before the start", () => {
    expect(dosesDue({ ...medication, startOn: "2026-10-31" }, NOW)).toBe(0);
  });
});
