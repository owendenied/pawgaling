import type { Pet } from "@/lib/types/pet";

import { manilaDateTime } from "./dates";
import { MOCK_IDS } from "./ids";

/**
 * The two sample pets: an Aspin and a Puspin, the default demo pets.
 * Their traits match the photo fixtures in src/lib/ai/fixtures/traits.
 */
export function createMockPets(now: Date): Pet[] {
  return [
    {
      id: MOCK_IDS.pets.bantay,
      name: "Bantay",
      species: "dog",
      breed: "Aspin",
      isMixedBreed: true,
      birthDate: "2023-06-15",
      sex: "male",
      weightKg: 14,
      photoPath: null,
      traits: {
        coatPrimary: "#C68642",
        coatSecondary: "#F3E3C7",
        pattern: 1,
        ears: 1,
        tail: 1,
        build: 1,
      },
      createdAt: manilaDateTime(now, -14, "19:30"),
    },
    {
      id: MOCK_IDS.pets.mingming,
      name: "Mingming",
      species: "cat",
      breed: "Puspin",
      isMixedBreed: true,
      birthDate: "2021-02-10",
      sex: "female",
      weightKg: 4.2,
      photoPath: null,
      traits: {
        coatPrimary: "#E8964F",
        coatSecondary: "#B85E24",
        pattern: 2,
        ears: 0,
        tail: 0,
        build: 0,
      },
      createdAt: manilaDateTime(now, -14, "19:45"),
    },
  ];
}
