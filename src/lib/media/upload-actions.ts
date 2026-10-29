"use server";

import { z } from "zod";

import { requireOwnerId } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";

import { PET_MEDIA_BUCKET, photoFolder, type PhotoFolder } from "./storage";

export interface UploadTicket {
  path: string;
  token: string;
}

const folderSchema = z.enum(["photos", "cards"]);

/**
 * Lets the browser upload one pet photo or card photo straight to private
 * storage. The server picks the path inside the owner's folder, so the
 * browser can't write anywhere else, and every photo gets a new name. The
 * signed URL lasts two hours.
 *
 * @param folder - Pet photos (the default) or vaccine card photos.
 * @returns The path and upload token, or null when storage refused.
 */
export async function createPhotoUpload(
  folder: PhotoFolder = "photos",
): Promise<UploadTicket | null> {
  const ownerId = await requireOwnerId();
  const parsed = folderSchema.safeParse(folder);
  if (!parsed.success) return null;
  const path = `${photoFolder(ownerId, parsed.data)}${crypto.randomUUID()}.jpg`;
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from(PET_MEDIA_BUCKET)
    .createSignedUploadUrl(path);
  return error ? null : { path: data.path, token: data.token };
}
