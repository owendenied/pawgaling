"use server";

import { revalidatePath } from "next/cache";

import type { DeleteResult } from "@/components/ui/confirm-delete-button";
import { requireOwnerId } from "@/lib/auth/viewer";
import { removeMedia } from "@/lib/media/delete";
import { createClient } from "@/lib/supabase/server";
import { idSchema } from "@/lib/types/common";
import { mediaKindSchema, type MediaKind } from "@/lib/types/media";

/**
 * Deletes one file from a finished check-in: its clip or photo. The
 * comparison already ran, so the result stays as written. The row goes
 * first, so the page never links to a file that's gone.
 *
 * @param checkInId - The check-in.
 * @param kind - Which file to delete.
 * @returns Nothing when the file is gone, or an error to show.
 */
export async function deleteCheckInMedia(
  checkInId: string,
  kind: MediaKind,
): Promise<DeleteResult> {
  const ownerId = await requireOwnerId();
  if (
    !idSchema.safeParse(checkInId).success ||
    !mediaKindSchema.safeParse(kind).success
  ) {
    return { error: "We couldn't find that file. Try refreshing the page." };
  }

  const supabase = await createClient();
  const removed = await supabase
    .from("check_in_media")
    .delete()
    .eq("owner_id", ownerId)
    .eq("check_in_id", checkInId)
    .eq("kind", kind)
    .select("path");
  if (removed.error) {
    return {
      error:
        "We couldn't delete it right now. Check your connection and try again.",
    };
  }

  const failed = await removeMedia(
    supabase,
    removed.data.map((row) => row.path),
  );
  if (failed > 0) {
    console.error(`Deleting check-in media left ${failed} file(s) in storage.`);
  }

  revalidatePath(`/recovery/check-in/${checkInId}`);
  // The newest check-in photo can hang on Home's wall.
  revalidatePath("/home");
}
