"use client";

import { PetAvatar } from "./pet-avatar";
import { avatarLabel, usePetState, type PetStateInput } from "./use-pet-state";

/**
 * A pet's avatar showing how the pet is doing right now, worked out from
 * its data by `usePetState`.
 */
export function LivePetAvatar({
  className,
  ...input
}: PetStateInput & { className?: string }) {
  const state = usePetState(input);
  return (
    <PetAvatar
      {...state}
      aria-label={avatarLabel(input.pet.name, state)}
      className={className}
    />
  );
}
