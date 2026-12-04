"use client";

import type { PetStateInput } from "@/components/avatar/use-pet-state";
import { coatInk } from "@/lib/design/coat-ink";

import { useLambing } from "./look-context";
import { PetPortrait } from "./pet-portrait";
import { useCurrentPet } from "./use-current-pet";

/**
 * The stage of a place: the pet on screen (from the `pet` search
 * parameter, like the top row) standing in front of its name. A place
 * that knows more about the pet's day passes it in `state`, so the pet
 * looks the way Today shows it.
 */
export function PlaceStage({
  size = "short",
  mast,
  state,
  celebrate = false,
}: {
  size?: "full" | "short" | "medium";
  /** Words behind the pet in place of its name. */
  mast?: string;
  state?: Omit<PetStateInput, "pet">;
  /** The pet cheers once when it appears (Galing!). */
  celebrate?: boolean;
}) {
  const pets = useLambing()?.pets ?? [];
  const { current } = useCurrentPet(pets);
  if (!current) return null;
  return (
    <PetPortrait
      {...state}
      pet={current}
      nameInk={coatInk(current.traits.coatPrimary)}
      heading={false}
      size={size}
      mast={mast}
      celebrate={celebrate}
    />
  );
}
