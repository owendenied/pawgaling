"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireOwnerId } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";
import { idSchema } from "@/lib/types/common";

export type DeletePetResult = { error: string } | void;

/**
 * Deletes one of the signed-in owner's pets. Child rows (checks, records,
 * reminders, recovery plans, summaries) cascade automatically via FK.
 * Storage objects under `pet-media/{ownerId}/{petId}` are cleaned up
 * best-effort so a storage hiccup never blocks deleting the pet profile.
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

  // Best-effort cleanup of stored pet photos/clips under this pet's folder.
  try {
    const folder = `${ownerId}/${petId}`;
    const listed = await supabase.storage.from("pet-media").list(folder);
    if (listed.data && listed.data.length > 0) {
      const paths = listed.data.map((entry) => `${folder}/${entry.name}`);
      await supabase.storage.from("pet-media").remove(paths);
    }
  } catch (error) {
    console.error("Best-effort pet storage cleanup failed:", error);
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

  const remaining = await supabase
    .from("pets")
    .select("id")
    .eq("owner_id", ownerId)
    .limit(1);

  revalidatePath("/home");
  revalidatePath("/settings");
  revalidatePath("/records");
  revalidatePath("/journal");
  revalidatePath("/recovery");

  redirect(
    remaining.data && remaining.data.length > 0 ? "/home" : "/onboarding",
  );
}
