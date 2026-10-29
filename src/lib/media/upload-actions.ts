"use server";

import { requireOwnerId } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";

import { PET_MEDIA_BUCKET, photoFolder } from "./storage";

export interface UploadTicket {
  path: string;
  token: string;
}

/**
 * Lets the browser upload one pet photo straight to private storage. The
 * server picks the path inside the owner's folder, so the browser can't
 * write anywhere else, and every photo gets a new name. The signed URL
 * lasts two hours.
 *
 * @returns The path and upload token, or null when storage refused.
 */
export async function createPhotoUpload(): Promise<UploadTicket | null> {
  const ownerId = await requireOwnerId();
  const path = `${photoFolder(ownerId)}${crypto.randomUUID()}.jpg`;
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from(PET_MEDIA_BUCKET)
    .createSignedUploadUrl(path);
  return error ? null : { path: data.path, token: data.token };
}
