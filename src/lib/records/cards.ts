import "server-only";

import { isOwnedStoragePath, PET_MEDIA_BUCKET } from "@/lib/media/storage";
import { createClient } from "@/lib/supabase/server";

/**
 * The folder for an owner's vaccine card photos, apart from pet photos so
 * cards can be found and deleted with their records. Storage policies
 * only let owners reach paths that start with their own id.
 *
 * @param ownerId - The owner's user id.
 * @returns The folder, ending in a slash.
 */
export function cardFolder(ownerId: string): string {
  return `${ownerId}/cards/`;
}

/**
 * Deletes a scanned card photo once no record points at it any more, so
 * the card goes with its last record (or with a scan the owner dropped).
 * Runs as the owner: RLS limits both the check and the delete to them.
 *
 * @param ownerId - The signed-in owner.
 * @param path - The card photo's path in the pet-media bucket.
 * @returns Whether the photo is gone (or wasn't the owner's card to keep).
 */
export async function removeCardIfUnused(
  ownerId: string,
  path: string,
): Promise<boolean> {
  if (!isOwnedStoragePath(ownerId, "cards", path)) return false;
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("health_records")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", ownerId)
    .eq("source_image_path", path);
  if (error || count !== 0) return false;
  const removed = await supabase.storage.from(PET_MEDIA_BUCKET).remove([path]);
  return removed.error === null;
}
