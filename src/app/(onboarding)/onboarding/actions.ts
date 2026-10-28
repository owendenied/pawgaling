"use server";

import { requireOwnerId } from "@/lib/auth/viewer";
import { CONSENT_VERSION } from "@/lib/consent";
import { manilaDay } from "@/lib/format/dates";
import { photoFolder } from "@/lib/media/storage";
import { createClient } from "@/lib/supabase/server";
import { newPetSchema, type NewPet } from "@/lib/types/pet";

/**
 * Records that the signed-in owner agreed to the current consent screen.
 * The version is set here, never by the browser, and the database stamps
 * the time.
 *
 * @returns Whether the consent was saved.
 */
export async function recordConsent(): Promise<boolean> {
  await requireOwnerId();
  const supabase = await createClient();
  const { error } = await supabase
    .from("consents")
    .insert({ version: CONSENT_VERSION });
  return error === null;
}

export type SavePetResult = { petId: string } | { error: string };

/**
 * Saves the pet from onboarding for the signed-in owner, with the traits
 * they confirmed and the photo they uploaded.
 *
 * @param input - The pet; checked again here, since it comes from the browser.
 * @returns The new pet's id, or an error to show.
 */
export async function savePet(input: NewPet): Promise<SavePetResult> {
  const ownerId = await requireOwnerId();
  const parsed = newPetSchema.safeParse(input);
  const pet = parsed.data;
  if (
    !pet ||
    pet.birthDate > manilaDay(new Date()) ||
    (pet.photoPath !== null && !pet.photoPath.startsWith(photoFolder(ownerId)))
  ) {
    return { error: "Some details don't look right. Go back and check them." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pets")
    .insert({
      name: pet.name,
      species: pet.species,
      breed: pet.breed,
      is_mixed_breed: pet.isMixedBreed,
      birth_date: pet.birthDate,
      sex: pet.sex,
      weight_kg: pet.weightKg,
      photo_path: pet.photoPath,
      traits: pet.traits,
    })
    .select("id")
    .single();
  if (error) {
    return {
      error: `We couldn't save ${pet.name}. Check your connection and try again.`,
    };
  }
  return { petId: data.id };
}
