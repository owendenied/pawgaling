"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { aiMode } from "@/lib/ai/models";
import { mockTraits, readTraits } from "@/lib/ai/pipelines/traits";
import { AiUnavailableError, type AiUnavailableReason } from "@/lib/ai/router";
import type { TraitsOutput } from "@/lib/ai/schemas/traits";
import { requireOwnerId, requireViewer } from "@/lib/auth/viewer";
import { CONSENT_VERSION } from "@/lib/consent";
import { hasCurrentConsent } from "@/lib/consent-status";
import { manilaDay } from "@/lib/format/dates";
import { isOwnedStoragePath, PET_MEDIA_BUCKET } from "@/lib/media/storage";
import { createClient } from "@/lib/supabase/server";
import { storagePathSchema, type Species } from "@/lib/types/common";
import {
  newPetSchema,
  petSchema,
  type AvatarTraits,
  type NewPet,
} from "@/lib/types/pet";

// Mock answers wait a moment, so the waiting screen shows as it will with
// a real call.
const MOCK_DELAY_MS = 1200;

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
    (pet.photoPath !== null &&
      !isOwnedStoragePath(ownerId, "photos", pet.photoPath))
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
  // The app's layout lists the owner's pets and may already be cached
  // (sections prefetch it down to their loading screens), so drop it.
  revalidatePath("/", "layout");
  return { petId: data.id };
}

const traitsRequestSchema = z.object({
  photoPath: storagePathSchema.nullable(),
  pet: petSchema.pick({
    species: true,
    breed: true,
    isMixedBreed: true,
    birthDate: true,
  }),
});

export type TraitsRequest = z.infer<typeof traitsRequestSchema>;

export type TraitsReading =
  | { status: "found"; traits: AvatarTraits; confidence: number }
  | { status: "no-pet" }
  | { status: "other-species"; seen: Species }
  | { status: AiUnavailableReason };

/**
 * Reads the avatar traits from the onboarding photo. The demo, mock mode
 * and a missing photo answer from the recorded fixtures; otherwise the
 * server reads the photo from storage and asks Gemini once (see
 * docs/pipelines.md). The owner confirms or changes the traits before
 * anything is saved.
 *
 * @param input - The uploaded photo's path, and the pet as described.
 * @returns The traits, or why there are none.
 */
export async function readPetTraits(
  input: TraitsRequest,
): Promise<TraitsReading> {
  const viewer = await requireViewer();
  const parsed = traitsRequestSchema.safeParse(input);
  if (!parsed.success) return { status: "error" };
  const { photoPath, pet } = parsed.data;

  let output: TraitsOutput;
  if (viewer.kind === "demo" || aiMode() === "mock" || photoPath === null) {
    await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
    output = mockTraits(pet);
  } else {
    if (
      !(await hasCurrentConsent()) ||
      !isOwnedStoragePath(viewer.userId, "photos", photoPath)
    ) {
      return { status: "error" };
    }
    const supabase = await createClient();
    const { data, error } = await supabase.storage
      .from(PET_MEDIA_BUCKET)
      .download(photoPath);
    if (error) return { status: "error" };
    try {
      output = await readTraits({
        ownerId: viewer.userId,
        pet,
        photo: new Uint8Array(await data.arrayBuffer()),
      });
    } catch (caught) {
      if (caught instanceof AiUnavailableError)
        return { status: caught.reason };
      console.error(caught);
      return { status: "error" };
    }
  }

  if (!output.petFound || !output.traits || !output.species) {
    return { status: "no-pet" };
  }
  // Ears and tails mean different shapes for dogs and cats.
  if (output.species !== pet.species) {
    return { status: "other-species", seen: output.species };
  }
  return {
    status: "found",
    traits: output.traits,
    confidence: output.confidence,
  };
}
