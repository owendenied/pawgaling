"use client";

import type { BodyRegion } from "@/lib/types/body-regions";
import type { Sky } from "@/lib/format/time-of-day";

import { PetAvatar } from "./pet-avatar";
import { avatarLabel, usePetState, type PetStateInput } from "./use-pet-state";

/**
 * A pet's avatar showing how the pet is doing right now, worked out from
 * its data by `usePetState`. Pass `onRegionTap` for tap-to-point.
 */
export function LivePetAvatar({
  className,
  onRegionTap,
  selectedRegion,
  sky,
  ...input
}: PetStateInput & {
  className?: string;
  onRegionTap?: (region: BodyRegion) => void;
  selectedRegion?: BodyRegion | null;
  sky?: Sky;
}) {
  const state = usePetState(input);
  return (
    <PetAvatar
      {...state}
      aria-label={avatarLabel(input.pet.name, state)}
      onRegionTap={onRegionTap}
      selectedRegion={selectedRegion}
      sky={sky}
      className={className}
    />
  );
}
