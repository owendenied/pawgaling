import type { MeasurementRule } from "@/lib/types/measurements";

/**
 * The starter measurement rules, as the migration adds them, for a copy of
 * the app without Supabase (CI). Their sources are in docs/safety.md.
 */
export function createMockMeasurementRules(): MeasurementRule[] {
  return [
    {
      id: "8f2d3c1a-5b6e-4f70-9a81-0c2d3e4f5a61",
      code: "sleeping_breaths_dog",
      kind: "breaths_per_min",
      species: "dog",
      minAgeMonths: 12,
      context: "asleep",
      above: 30,
      urgency: "see_vet_soon",
      message:
        "That's faster breathing while asleep than healthy adult dogs usually have.",
      source:
        "Ohad DG, Rishniw M, Ljungvall I, Porciello F, Häggström J. Sleeping and resting respiratory rates in dogs with subclinical heart disease. J Am Vet Med Assoc. 2013;243(6):839-843.",
      vetReviewed: false,
    },
    {
      id: "9e3f4d2b-6c7f-4081-8b92-1d3e4f5a6b72",
      code: "sleeping_breaths_cat",
      kind: "breaths_per_min",
      species: "cat",
      minAgeMonths: 12,
      context: "asleep",
      above: 30,
      urgency: "see_vet_soon",
      message:
        "That's faster breathing while asleep than healthy adult cats usually have.",
      source:
        "Ljungvall I, Rishniw M, Porciello F, Ferasin L, Ohad DG. Sleeping and resting respiratory rates in healthy adult cats and cats with subclinical heart disease. J Feline Med Surg. 2014;16(4):281-290.",
      vetReviewed: false,
    },
  ];
}
