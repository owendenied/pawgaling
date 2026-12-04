"use server";

import { z } from "zod";

import { requireOwnerId } from "@/lib/auth/viewer";
import { hasCurrentConsent } from "@/lib/consent-status";
import { checkRateLimit } from "@/lib/security/rate-limit";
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

// Nothing is uploaded until the owner agreed to the current consent
// screen; the flows ask for it first, so this is the last guard.
async function signedUpload(
  ownerId: string,
  path: string,
): Promise<UploadTicket | null> {
  if (!(await hasCurrentConsent())) return null;
  if (!checkRateLimit(`upload:${ownerId}`, 30, 10 * 60_000)) return null;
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
 * lasts two hours. Refused until the owner agreed to the current consent.
 *
 * @returns The path and upload token, or null without consent or when
 *   storage refused.
 */
export async function createPhotoUpload(): Promise<UploadTicket | null> {
  const ownerId = await requireOwnerId();
  return signedUpload(
    ownerId,
    `${photoFolder(ownerId)}${crypto.randomUUID()}.jpg`,
  );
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
    ownerId,
    `${checkFolder(ownerId)}${crypto.randomUUID()}.${UPLOAD_TYPES[parsed.data]}`,
  );
}
