import { describe, expect, it } from "vitest";
import type { z } from "zod";

import { askOutputSchema } from "@/lib/ai/schemas/ask";
import { followUpOutputSchema } from "@/lib/ai/schemas/follow-up";
import { recordScanOutputSchema } from "@/lib/ai/schemas/record-scan";
import { traitsOutputSchema } from "@/lib/ai/schemas/traits";
import { triageOutputSchema } from "@/lib/ai/schemas/triage";
import {
  recoveryRecapOutputSchema,
  vetSummaryOutputSchema,
} from "@/lib/ai/schemas/writing";

import { fixtures } from ".";

type Case = [name: string, fixture: unknown, schema: z.ZodType];

function casesFor(
  pipeline: string,
  group: Record<string, unknown>,
  schema: z.ZodType,
): Case[] {
  return Object.entries(group).map(([name, fixture]) => [
    `${pipeline}/${name}`,
    fixture,
    schema,
  ]);
}

const { vetSummary, recoveryRecap } = fixtures.writing;
const cases: Case[] = [
  ...casesFor("triage", fixtures.triage, triageOutputSchema),
  ...casesFor("traits", fixtures.traits, traitsOutputSchema),
  ...casesFor("recordScan", fixtures.recordScan, recordScanOutputSchema),
  ...casesFor("followUp", fixtures.followUp, followUpOutputSchema),
  ...casesFor("writing", { vetSummary }, vetSummaryOutputSchema),
  ...casesFor("writing", { recoveryRecap }, recoveryRecapOutputSchema),
  ...casesFor("ask", fixtures.ask, askOutputSchema),
];

// A light guard so recorded examples never model unsafe output. The real
// medication filter lives in src/lib/safety/ and runs on every result.
const MEDICATION_WORDING =
  /\b\d+(\.\d+)?\s?(mg|ml|mcg)\b|\b(tablets?|capsules?|pills?|syrup|antibiotics?|painkillers?|paracetamol|ibuprofen|aspirin|amoxicillin)\b/i;
const VET_AVOIDANCE_WORDING =
  /no vet|(don't|do not|doesn't|does not) need (a|to see a) vet|no need to see a vet/i;

describe("AI fixtures", () => {
  it.each(cases)(
    "%s matches its pipeline's schema",
    (_name, fixture, schema) => {
      const result = schema.safeParse(fixture);
      expect(result.success, JSON.stringify(result.error?.issues)).toBe(true);
    },
  );

  it.each(cases)(
    "%s has no medication or vet-avoidance wording",
    (_name, fixture) => {
      const text = JSON.stringify(fixture);
      expect(text).not.toMatch(MEDICATION_WORDING);
      expect(text).not.toMatch(VET_AVOIDANCE_WORDING);
    },
  );

  it("has a wording guard that catches unsafe text", () => {
    expect("Give 250 mg twice a day").toMatch(MEDICATION_WORDING);
    expect("Half a tablet with food").toMatch(MEDICATION_WORDING);
    expect("He doesn't need a vet").toMatch(VET_AVOIDANCE_WORDING);
  });

  it("covers all three urgency levels for triage", () => {
    const levels = Object.values(fixtures.triage).map(
      (fixture) => fixture.urgency,
    );
    expect(new Set(levels)).toEqual(
      new Set(["go_now", "see_vet_soon", "monitor"]),
    );
  });
});
