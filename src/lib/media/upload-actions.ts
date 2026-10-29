"use server";

import { z } from "zod";

import { requireOwnerId } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";

import {
  checkFolder,
  PET_MEDIA_BUCKET,
  photoFolder,
  UPLOAD_TYPES,
  type UploadType,
} from "./storage";

export interface UploadTicket {
  path: string;
  token: string;
}

async function signedUpload(path: string): Promise<UploadTicket | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from(PET_MEDIA_BUCKET)
    .createSignedUploadUrl(path);
  return error ? null : { path: data.path, token: data.token };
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
  return signedUpload(`${photoFolder(ownerId)}${crypto.randomUUID()}.jpg`);
}

const uploadTypeSchema = z.enum(
  Object.keys(UPLOAD_TYPES) as [UploadType, ...UploadType[]],
);

/**
 * Like `createPhotoUpload`, for a symptom check's clip, photo or voice
 * note. The extension comes from the file type, which must be one the
 * bucket accepts.
 *
 * @param type - The file's type, e.g. "video/mp4".
 * @returns The path and upload token, or null for another type or when
 *   storage refused.
 */
export async function createCheckUpload(
  type: UploadType,
): Promise<UploadTicket | null> {
  const ownerId = await requireOwnerId();
  const parsed = uploadTypeSchema.safeParse(type);
  if (!parsed.success) return null;
  return signedUpload(
    `${checkFolder(ownerId)}${crypto.randomUUID()}.${UPLOAD_TYPES[parsed.data]}`,
  );
}
