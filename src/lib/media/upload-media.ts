import { createClient } from "@/lib/supabase/client";

import { PET_MEDIA_BUCKET, uploadType } from "./storage";
import {
  createCheckUpload,
  createPhotoUpload,
  type UploadTicket,
} from "./upload-actions";

async function upload(
  ticket: UploadTicket | null,
  file: Blob,
  contentType: string,
): Promise<string> {
  if (!ticket) throw new Error("Storage didn't accept the upload");
  const { error } = await createClient()
    .storage.from(PET_MEDIA_BUCKET)
    .uploadToSignedUrl(ticket.path, ticket.token, file, { contentType });
  if (error) throw error;
  return ticket.path;
}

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
  return upload(await createPhotoUpload(), photo, "image/jpeg");
}

/**
 * Uploads a symptom check's prepared clip, photo or voice note the same
 * way, into the owner's checks folder.
 *
 * @param file - The prepared file; its type must be one the bucket takes.
 * @returns The file's path in the pet-media bucket.
 * @throws Error for another file type, or when the upload fails.
 */
export async function uploadCheckMedia(file: Blob): Promise<string> {
  const type = uploadType(file.type);
  if (!type) throw new Error(`Can't upload a ${file.type || "file"} here`);
  return upload(await createCheckUpload(type), file, type);
}
