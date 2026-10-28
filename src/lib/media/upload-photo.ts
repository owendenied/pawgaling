import { createClient } from "@/lib/supabase/client";

import { PET_MEDIA_BUCKET } from "./storage";
import { createPhotoUpload } from "./upload-actions";

/**
 * Uploads a cleaned photo (see `preparePhoto`) from the browser straight
 * to private storage with a signed upload URL. The file never passes
 * through our server, whose functions reject bodies over 4.5 MB.
 *
 * @param photo - The re-encoded JPEG.
 * @returns The photo's path in the pet-media bucket.
 * @throws Error when the upload can't start or doesn't finish.
 */
export async function uploadPhoto(photo: Blob): Promise<string> {
  const ticket = await createPhotoUpload();
  if (!ticket) throw new Error("Storage didn't accept the upload");
  const { error } = await createClient()
    .storage.from(PET_MEDIA_BUCKET)
    .uploadToSignedUrl(ticket.path, ticket.token, photo, {
      contentType: "image/jpeg",
    });
  if (error) throw error;
  return ticket.path;
}
