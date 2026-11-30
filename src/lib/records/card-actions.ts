"use server";

import { getViewer, requireOwnerId } from "@/lib/auth/viewer";
import { hasCurrentConsent } from "@/lib/consent-status";
import { PET_MEDIA_BUCKET } from "@/lib/media/storage";
import type { UploadTicket } from "@/lib/media/upload-actions";
import { createClient } from "@/lib/supabase/server";

import { cardFolder, removeCardIfUnused } from "./cards";

/**
 * Lets the browser upload one card photo straight to private storage,
 * like `createPhotoUpload` does for pet photos. The server picks a new
 * path in the owner's cards folder. Refused until the owner agreed to the
 * current consent.
 *
 * @returns The path and upload token, or null without consent or when
 *   storage refused.
 */
export async function createCardUpload(): Promise<UploadTicket | null> {
  const ownerId = await requireOwnerId();
  if (!(await hasCurrentConsent())) return null;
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
  if (viewer?.kind !== "owner") return;
  await removeCardIfUnused(viewer.userId, photoPath);
}
