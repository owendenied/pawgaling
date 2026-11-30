"use server";

import { revalidatePath } from "next/cache";

import { getViewer } from "@/lib/auth/viewer";
import { manilaDay } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";
import { idSchema } from "@/lib/types/common";
import { petSchema, type Pet } from "@/lib/types/pet";

const detailsEdit = petSchema
  .pick({
    name: true,
    breed: true,
    isMixedBreed: true,
    birthDate: true,
    sex: true,
    weightKg: true,
  })
  .extend({ petId: idSchema });

export type PetDetailsEdit = Pick<
  Pet,
  "name" | "breed" | "isMixedBreed" | "birthDate" | "sex" | "weightKg"
> & { petId: string };

/**
 * Saves a pet's name, breed, birth date, sex and weight for the signed-in
 * owner. Species stays as it is: the avatar and checks are built for it.
 * Checked again here, since it comes from the browser; row-level security
 * and the owner filter keep it to the owner's own pets.
 *
 * @param input - The pet's id and its new details.
 * @returns An error to show, or that it was saved.
 */
export async function savePetDetails(
  input: PetDetailsEdit,
): Promise<{ error: string } | { saved: true }> {
  const viewer = await getViewer();
  if (viewer?.kind !== "owner") {
    return { error: "Sample pets can't be changed. Create an account first." };
  }

  const parsed = detailsEdit.safeParse(input);
  if (!parsed.success || parsed.data.birthDate > manilaDay(new Date())) {
    return {
      error: "Some details don't look right. Check them and try again.",
    };
  }

  const { petId, ...details } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pets")
    .update({
      name: details.name,
      breed: details.breed,
      is_mixed_breed: details.isMixedBreed,
      birth_date: details.birthDate,
      sex: details.sex,
      weight_kg: details.weightKg,
    })
    .eq("id", petId)
    .eq("owner_id", viewer.userId)
    .select("id")
    .maybeSingle();

  if (error) {
    return {
      error: `We couldn't save ${details.name}'s details. Check your connection and try again.`,
    };
  }
  if (!data) return { error: "We couldn't find this pet." };

  // The name and age show across the app, in layouts that may be cached.
  revalidatePath("/", "layout");
  return { saved: true };
}
