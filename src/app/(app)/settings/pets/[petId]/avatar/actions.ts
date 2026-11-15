"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  readPetTraits,
  type TraitsReading,
} from "@/app/(onboarding)/onboarding/actions";
import { getViewer } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";
import { idSchema } from "@/lib/types/common";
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
