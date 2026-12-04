import type { Species } from "@/lib/types/common";
import type { AvatarTraits } from "@/lib/types/pet";

import { MOCK_IDS } from "./ids";
import { createMockPets } from "./pets";

/**
 * The sample dog's look (Bantay, the demo's Aspin), for a screen that
 * draws a pet but has none of the owner's to draw, such as the new
 * look's "page isn't here" outside the app.
 *
 * @returns Bantay's species and avatar traits.
 */
export function samplePetLook(): AvatarTraits & { species: Species } {
  const pets = createMockPets(new Date());
  const pet = pets.find(({ id }) => id === MOCK_IDS.pets.bantay) ?? pets[0];
  return { species: pet.species, ...pet.traits };
}
