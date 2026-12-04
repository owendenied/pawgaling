"use client";

import { PetPhoto, type PetPhotoSize } from "@/components/pets/pet-photo";

import { useLambing } from "./look-context";

/**
 * A pet's round face by its id, for server screens in the new look: the
 * photo or drawn face the row and dock already use. Nothing when the pet
 * isn't one of the owner's.
 */
export function PetFace({
  petId,
  size,
  className,
}: {
  petId: string;
  size: PetPhotoSize;
  className?: string;
}) {
  const pet = useLambing()?.faces.find((face) => face.id === petId);
  if (!pet) return null;
  return (
    <PetPhoto
      species={pet.species}
      photoUrl={pet.photoUrl}
      coat={pet.coat}
      traits={pet.traits}
      size={size}
      className={className}
    />
  );
}
