// @vitest-environment node
import { describe, expect, it } from "vitest";

import { createMockData, MOCK_IDS } from "@/lib/mock";

import { buildVetSummary } from "./build";
import { renderSummaryPdf, summaryPdfName } from "./pdf";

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

describe("renderSummaryPdf", () => {
  it("makes a PDF of the summary", async () => {
    const pdf = await renderSummaryPdf(summary);
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(pdf.length).toBeGreaterThan(2000);
  });
});

describe("summaryPdfName", () => {
  it("names the file after the pet and the day, in plain letters", () => {
    expect(summaryPdfName(summary)).toBe("Bantay-vet-summary-2026-10-30.pdf");
    expect(
      summaryPdfName({
        ...summary,
        pet: { ...summary.pet, name: "Niño Boy!" },
      }),
    ).toBe("Ni-o-Boy-vet-summary-2026-10-30.pdf");
  });
});
