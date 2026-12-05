"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireOwnerId } from "@/lib/auth/viewer";
import { petMediaPaths, removeMedia } from "@/lib/media/delete";
import { createClient } from "@/lib/supabase/server";
import { idSchema } from "@/lib/types/common";

export type DeletePetResult = { error: string } | void;

/**
 * Deletes one of the signed-in owner's pets. Child rows (checks, records,
 * reminders, recovery plans, summaries) cascade automatically via FK.
 * The pet's files (photo, check and check-in clips, voice notes, card
 * photos) are found through those rows first, then removed from storage.
 */
export async function deletePet(petId: string): Promise<DeletePetResult> {
  const ownerId = await requireOwnerId();
  if (!idSchema.safeParse(petId).success) {
    return { error: "We couldn't find that pet. Try refreshing the page." };
  }

  const supabase = await createClient();
  const owned = await supabase
    .from("pets")
    .select("id")
    .eq("owner_id", ownerId)
    .eq("id", petId)
    .maybeSingle();

  if (owned.error || !owned.data) {
    return { error: "That pet is already gone or belongs to another account." };
  }

  // Files live in the owner's photos/, checks/ and cards/ folders, not in
  // a folder per pet, so find them through the rows before those rows
  // cascade away. If that read fails, stop: deleting now would leave the
  // files behind with nothing pointing at them.
  let mediaPaths: string[];
  try {
    mediaPaths = await petMediaPaths(supabase, ownerId, petId);
  } catch (error) {
    console.error("Couldn't list the pet's files before deleting:", error);
    return {
      error:
        "We couldn't delete that pet right now. Check your connection and try again.",
    };
  }

  const removed = await supabase
    .from("pets")
    .delete()
    .eq("owner_id", ownerId)
    .eq("id", petId)
    .select("id");

  if (removed.error || !removed.data || removed.data.length === 0) {
    return {
      error:
        "We couldn't delete that pet right now. Check your connection and try again.",
    };
  }

  // After the rows, so a failed row delete never leaves a pet whose files
  // are gone. Deleting the account later sweeps any file this misses.
  const failed = await removeMedia(supabase, mediaPaths);
  if (failed > 0) {
    console.error(`Deleting a pet left ${failed} file(s) in storage.`);
  }

  const remaining = await supabase
    .from("pets")
    .select("id")
    .eq("owner_id", ownerId)
    .limit(1);

  revalidatePath("/", "layout");
  revalidatePath("/home");
  revalidatePath("/settings");
  revalidatePath("/records");
  revalidatePath("/journal");
  revalidatePath("/recovery");

  redirect(
    remaining.data && remaining.data.length > 0 ? "/home" : "/onboarding",
  );
}
