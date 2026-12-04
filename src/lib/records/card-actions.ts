"use server";

import { getViewer, requireOwnerId } from "@/lib/auth/viewer";
import { hasCurrentConsent } from "@/lib/consent-status";
import { PET_MEDIA_BUCKET } from "@/lib/media/storage";
import type { UploadTicket } from "@/lib/media/upload-actions";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { storagePathSchema } from "@/lib/types/common";

import { cardFolder, removeCardIfUnused } from "./cards";

export async function createCardUpload(): Promise<UploadTicket | null> {
  const ownerId = await requireOwnerId();
  if (!(await hasCurrentConsent())) return null;
  if (!checkRateLimit(`upload:${ownerId}`, 30, 10 * 60_000)) return null;
  const path = `${cardFolder(ownerId)}${crypto.randomUUID()}.jpg`;
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from(PET_MEDIA_BUCKET)
    .createSignedUploadUrl(path);
  return error ? null : { path: data.path, token: data.token };
}

/**
 * Deletes a card photo the owner uploaded but won't save records from,
 * e.g. when they choose another photo. Photos that records point at stay.
 *
 * @param photoPath - The card photo's path.
 */
export async function discardCard(photoPath: string): Promise<void> {
  const viewer = await getViewer();
  const parsed = storagePathSchema.safeParse(photoPath);
  if (viewer?.kind !== "owner" || !parsed.success) return;
  await removeCardIfUnused(viewer.userId, parsed.data);
}
