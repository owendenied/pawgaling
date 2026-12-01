import type { Pet } from "@/lib/types/pet";

import { manilaDateTime } from "./dates";
import { MOCK_IDS } from "./ids";

/**
 * The two sample pets: an Aspin and a Puspin, the default demo pets.
 * Bantay wears the dog scene's own default look (the classic dog from the
 * approved art: a solid orange coat with a cream chest, standard ears,
 * tail and muzzle). Mingming's traits match her photo fixture in
 * src/lib/ai/fixtures/traits.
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
        coatPrimary: "#E8944F",
        coatSecondary: "#FBE0C5",
        pattern: 0,
        ears: 0,
        tail: 0,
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
