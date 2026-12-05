"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  readPetTraits,
  type TraitsReading,
} from "@/app/(onboarding)/onboarding/actions";
import type { DeleteResult } from "@/components/ui/confirm-delete-button";
import { getViewer } from "@/lib/auth/viewer";
import { hasCurrentConsent } from "@/lib/consent-status";
import { ownedPaths, removeMedia } from "@/lib/media/delete";
import { isOwnedStoragePath } from "@/lib/media/storage";
import { createClient } from "@/lib/supabase/server";
import { idSchema, storagePathSchema } from "@/lib/types/common";
import { avatarTraitsSchema, type AvatarTraits } from "@/lib/types/pet";

const avatarEdit = z.object({
  petId: idSchema,
  traits: avatarTraitsSchema,
});

export async function saveAvatar(input: {
  petId: string;
  traits: AvatarTraits;
}): Promise<{ error: string } | { saved: true }> {
  const viewer = await getViewer();
  if (viewer?.kind !== "owner")
    return { error: "Sign in to save your pet’s avatar." };

  const result = avatarEdit.safeParse(input);
  if (!result.success)
    return {
      error:
        "Some avatar details don’t look right. Check the options and try again.",
    };

  const { petId, traits } = result.data;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pets")
    .update({ traits })
    .eq("id", petId)
    .eq("owner_id", viewer.userId)
    .select("id")
    .maybeSingle();

  if (error) return { error: "We couldn’t save the avatar. Try again." };
  if (!data) return { error: "We couldn’t find this pet." };

  revalidatePath("/", "layout");
  revalidatePath("/home");
  revalidatePath(`/settings/pets/${petId}/avatar`);
  return { saved: true };
}

export async function readSavedAvatarPhoto(
  petId: string,
): Promise<TraitsReading> {
  const viewer = await getViewer();
  const parsed = idSchema.safeParse(petId);
  if (viewer?.kind !== "owner" || !parsed.success) return { status: "error" };

  const supabase = await createClient();
  const { data: pet, error } = await supabase
    .from("pets")
    .select("photo_path, species, breed, is_mixed_breed, birth_date")
    .eq("id", parsed.data)
    .eq("owner_id", viewer.userId)
    .maybeSingle();

  if (error || !pet?.photo_path) return { status: "error" };

  return readPetTraits({
    photoPath: pet.photo_path,
    pet: {
      species: pet.species,
      breed: pet.breed,
      isMixedBreed: pet.is_mixed_breed,
      birthDate: pet.birth_date,
    },
  });
}

const photoSave = z.object({
  petId: idSchema,
  photoPath: storagePathSchema,
});

export type SavePetPhotoResult = { error: string } | { saved: true };

/**
 * Saves a photo the owner just uploaded (see `uploadPhoto`) as the pet's
 * profile photo, then deletes the photo it replaces. The browser cleaned
 * and uploaded the file; here the path is checked again, since it comes
 * from the browser: it must be a new file in the owner's own photos
 * folder, and no other pet may already use it (or replacing one pet's
 * photo could delete another's). The row changes first, so nothing ever
 * links to a deleted file; if it can't, the new file is deleted instead,
 * so nothing is left in storage. The avatar keeps its look.
 *
 * @param input - The pet, and the path `uploadPhoto` returned.
 * @returns Whether the photo was saved, or an error to show.
 */
export async function savePetPhoto(input: {
  petId: string;
  photoPath: string;
}): Promise<SavePetPhotoResult> {
  const viewer = await getViewer();
  if (viewer?.kind !== "owner") return { error: "Sign in to add a photo." };
  const ownerId = viewer.userId;

  const parsed = photoSave.safeParse(input);
  if (
    !parsed.success ||
    !isOwnedStoragePath(ownerId, "photos", parsed.data.photoPath)
  ) {
    return { error: "We couldn't use that photo. Choose it again." };
  }
  // The upload itself needed consent; this is the last guard.
  if (!(await hasCurrentConsent())) {
    return {
      error:
        "Agree to how photos are used first. Refresh the page and try again.",
    };
  }

  const { petId, photoPath } = parsed.data;
  const supabase = await createClient();
  const [pet, users] = await Promise.all([
    supabase
      .from("pets")
      .select("photo_path")
      .eq("id", petId)
      .eq("owner_id", ownerId)
      .maybeSingle(),
    supabase
      .from("pets")
      .select("id")
      .eq("owner_id", ownerId)
      .eq("photo_path", photoPath)
      .limit(1),
  ]);
  if (pet.error || users.error) {
    return {
      error: "We couldn't save the photo. Check your connection and try again.",
    };
  }
  const usedBy = users.data[0]?.id;
  // Saved already, e.g. a retry after the answer was lost.
  if (usedBy === petId) return { saved: true };
  if (usedBy) return { error: "We couldn't use that photo. Choose it again." };

  // From here the new file belongs to no pet, so a failure deletes it.
  async function discardUpload(error: string): Promise<SavePetPhotoResult> {
    const failed = await removeMedia(
      supabase,
      ownedPaths(ownerId, [photoPath]),
    );
    if (failed > 0) console.error("An unsaved pet photo stayed in storage.");
    return { error };
  }

  if (!pet.data) return discardUpload("We couldn't find this pet.");

  const updated = await supabase
    .from("pets")
    .update({ photo_path: photoPath })
    .eq("id", petId)
    .eq("owner_id", ownerId)
    .select("id")
    .maybeSingle();
  if (updated.error || !updated.data) {
    return discardUpload(
      "We couldn't save the photo. Check your connection and try again.",
    );
  }

  const replaced = pet.data.photo_path;
  if (replaced) {
    const failed = await removeMedia(supabase, ownedPaths(ownerId, [replaced]));
    if (failed > 0) console.error("A replaced pet photo stayed in storage.");
  }

  // Home's wall, the pet photos in the sidebar and top bar, and this page
  // all sign the new photo.
  revalidatePath("/", "layout");
  return { saved: true };
}

/**
 * Deletes the pet's saved photo. The avatar keeps its look (the traits are
 * saved apart from the photo); only "Suggest from saved photo" goes away.
 *
 * @param petId - The pet.
 * @returns Nothing when the photo is gone, or an error to show.
 */
export async function removePetPhoto(petId: string): Promise<DeleteResult> {
  const viewer = await getViewer();
  if (viewer?.kind !== "owner" || !idSchema.safeParse(petId).success) {
    return { error: "We couldn't find that photo. Try refreshing the page." };
  }

  const supabase = await createClient();
  const pet = await supabase
    .from("pets")
    .select("photo_path")
    .eq("id", petId)
    .eq("owner_id", viewer.userId)
    .maybeSingle();
  if (pet.error || !pet.data) {
    return { error: "We couldn't find that photo. Try refreshing the page." };
  }

  // Clear the row first, so nothing links to a file that's gone.
  const cleared = await supabase
    .from("pets")
    .update({ photo_path: null })
    .eq("id", petId)
    .eq("owner_id", viewer.userId);
  if (cleared.error) {
    return {
      error:
        "We couldn't delete the photo right now. Check your connection and try again.",
    };
  }

  const failed = await removeMedia(
    supabase,
    ownedPaths(viewer.userId, [pet.data.photo_path]),
  );
  if (failed > 0) console.error("Deleting a pet photo left it in storage.");

  revalidatePath("/", "layout");
  revalidatePath(`/settings/pets/${petId}/avatar`);
  revalidatePath("/settings");
}
