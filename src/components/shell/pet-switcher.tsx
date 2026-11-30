import { PetMenu } from "@/components/home/pet-menu";
import { formatAge } from "@/lib/format/dates";
import type { Pet } from "@/lib/types/pet";
import { cn } from "@/lib/utils";

/**
 * Moving between the owner's pets on a screen, on phones and tablets: the
 * same pet chip as Home's, opening a menu of the pets. On desktop the
 * sidebar lists the pets instead. The chosen pet is kept in the `pet`
 * search parameter, so it survives a reload and switching stays on the
 * same screen.
 *
 * @param photoUrls - Signed links by pet id, from `getPetPhotoUrls`.
 */
export function PetSwitcher({
  pets,
  currentId,
  path,
  photoUrls = {},
  className,
}: {
  pets: readonly Pet[];
  currentId: string;
  path: string;
  photoUrls?: Readonly<Record<string, string>>;
  className?: string;
}) {
  if (pets.length < 2) return null;
  const now = new Date();
  return (
    <PetMenu
      pets={pets.map((pet) => ({
        id: pet.id,
        name: pet.name,
        subtitle: `${pet.breed} · ${formatAge(pet.birthDate, now)}`,
        species: pet.species,
        coat: pet.traits.coatPrimary,
        photoUrl: photoUrls[pet.id],
        traits: { species: pet.species, ...pet.traits },
      }))}
      currentId={currentId}
      path={path}
      className={cn("self-start lg:hidden", className)}
    />
  );
}

/**
 * Picks the pet a screen should show from its `pet` search parameter.
 *
 * @returns The matching pet, or the first one when it's missing or unknown.
 */
export function choosePet<T extends Pet>(
  pets: readonly T[],
  requested: string | string[] | undefined,
): T | undefined {
  return pets.find((pet) => pet.id === requested) ?? pets[0];
}
