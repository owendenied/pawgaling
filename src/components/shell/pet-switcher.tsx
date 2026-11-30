import type { Pet } from "@/lib/types/pet";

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
