import { describe, expect, it } from "vitest";

import { createMockData, MOCK_IDS } from "@/lib/mock";
import { REMOVED_TEXT } from "@/lib/safety/medication-filter";
import { filterVetSummaryOutput } from "@/lib/safety/writing-filter";
import { buildVetSummary } from "@/lib/summary/build";

import { vetSummaryFacts, vetSummaryPrompt } from "../prompts/vet-summary.v1";
import { vetSummaryOutputSchema } from "../schemas/writing";
import { mockVetSummary, sampleVetSummary } from "./vet-summary";

const NOW = new Date("2026-10-30T10:00:00+08:00");
const data = createMockData(NOW);
const bantay = data.pets.find((pet) => pet.id === MOCK_IDS.pets.bantay)!;
const summary = buildVetSummary(
  {
    pet: bantay,
    checks: data.checks.filter((check) => check.petId === bantay.id),
    recovery: data,
    records: data.healthRecords.filter((r) => r.petId === bantay.id),
    written: null,
  },
  NOW,
);

describe("vetSummaryFacts", () => {
  it("never gives the model a medicine or its doses", () => {
    const facts = JSON.stringify(vetSummaryFacts(summary));
    for (const medication of data.medications) {
      expect(facts).not.toContain(medication.name);
      expect(facts).not.toContain(medication.instructions);
    }
    expect(facts).not.toMatch(/dose/i);
  });

  it("uses Manila days and urgency labels", () => {
    const { checks } = vetSummaryFacts(summary);
    expect(checks[0].date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(checks[0].urgency).toBe("See a vet within 24–48 hours");
  });
});

describe("vetSummaryPrompt", () => {
  it("starts from the shared safety rules and names the pet", () => {
    const { system, messages } = vetSummaryPrompt(summary);
    expect(system).toContain("Never mention or suggest any medicine");
    expect(system).toContain("Never name or suggest a diagnosis");
    expect(JSON.stringify(messages)).toContain("Bantay");
  });
});

describe("filterVetSummaryOutput", () => {
  it("drops sentences with medicine or dose wording, and empty lines", () => {
    const filtered = filterVetSummaryOutput({
      overview:
        "Bantay has been limping. He is on a prescribed medicine twice a day.",
      timeline: [
        { date: "2026-10-28", event: "Started limping" },
        { date: "2026-10-29", event: "Got 1 tablet of the medicine" },
      ],
      questionsForVet: [
        "What should we watch for at home?",
        "Should we raise the dose?",
      ],
    });
    expect(filtered).toEqual({
      overview: "Bantay has been limping.",
      timeline: [{ date: "2026-10-28", event: "Started limping" }],
      questionsForVet: ["What should we watch for at home?"],
    });
  });

  it("never leaves the overview empty", () => {
    expect(
      filterVetSummaryOutput({
        overview: "No vet needed.",
        timeline: [],
        questionsForVet: [],
      }).overview,
    ).toBe(REMOVED_TEXT);
  });
});

describe("mock drafts", () => {
  it("uses the recorded draft for the demo's sample pet", () => {
    expect(() =>
      vetSummaryOutputSchema.parse(sampleVetSummary()),
    ).not.toThrow();
  });

  it("puts any other pet's draft together from its own facts", () => {
    const draft = mockVetSummary({
      ...summary,
      pet: { ...summary.pet, name: "Kape" },
    });
    expect(draft.overview).toMatch(/^Kape: Aspin dog/);
    expect(draft.overview).toContain("See a vet within 24–48 hours");
    expect(draft.timeline.length).toBeGreaterThan(0);
    expect(() => vetSummaryOutputSchema.parse(draft)).not.toThrow();
  });
});
