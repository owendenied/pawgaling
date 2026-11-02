import { PET_MEDIA_BUCKET } from "@/lib/media/storage";
import { createClient } from "@/lib/supabase/client";

import { createCardUpload } from "./card-actions";

/**
 * Uploads a cleaned card photo (see `preparePhoto`) from the browser
 * straight to the owner's cards folder with a signed upload URL, so it
 * never passes through our server.
 *
 * @param photo - The re-encoded JPEG.
 * @returns The photo's path in the pet-media bucket.
 * @throws Error when the upload can't start or doesn't finish.
 */
export async function uploadCard(photo: Blob): Promise<string> {
  const ticket = await createCardUpload();
  if (!ticket) throw new Error("Storage didn't accept the upload");
  const { error } = await createClient()
    .storage.from(PET_MEDIA_BUCKET)
    .uploadToSignedUrl(ticket.path, ticket.token, photo, {
      contentType: "image/jpeg",
    });
  if (error) throw error;
  return ticket.path;
}
