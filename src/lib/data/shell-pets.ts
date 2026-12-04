import "server-only";

import type { SidebarPet } from "@/components/shell/sidebar-pets";
import { formatAge } from "@/lib/format/dates";
import type { Pet } from "@/lib/types/pet";

import { getPets } from ".";
import { getPetPhotoUrls } from "./pet-photos";

/**
 * The owner's pets for the app's frame: in full (for the stages that draw
 * them) and as the small summaries the pet switchers show, with signed
 * photo links.
 *
 * @param now - The time ages are worked out at.
 * @returns `owned`, the pets as stored, and `faces`, one summary each in
 *   the same order.
 */
export async function getShellPets(
  now: Date,
): Promise<{ owned: Pet[]; faces: SidebarPet[] }> {
  const owned = await getPets();
  const photoUrls = await getPetPhotoUrls(owned);
  const faces = owned.map((pet) => ({
    id: pet.id,
    name: pet.name,
    subtitle: `${pet.breed} · ${formatAge(pet.birthDate, now)}`,
    species: pet.species,
    coat: pet.traits.coatPrimary,
    photoUrl: photoUrls[pet.id],
    traits: { species: pet.species, ...pet.traits },
  }));
  return { owned, faces };
}
