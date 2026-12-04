import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { cardFolder } from "@/lib/records/cards";
import type { Database } from "@/lib/supabase/database.types";

import { PET_MEDIA_BUCKET, checkFolder, photoFolder } from "./storage";

type Client = SupabaseClient<Database>;

/** Storage removes at most this many paths per request. */
const REMOVE_BATCH = 100;
/** Storage lists at most this many entries per request. */
const LIST_PAGE = 1000;

/**
 * Keeps only paths inside the owner's own folder, once each. Storage
 * policies would refuse anything else anyway; this keeps a bad row from
 * turning into a confusing partial failure.
 *
 * @param ownerId - The signed-in owner.
 * @param paths - Candidate paths, possibly null or repeated.
 * @returns The owner's paths, without duplicates.
 */
export function ownedPaths(
  ownerId: string,
  paths: readonly (string | null | undefined)[],
): string[] {
  const prefix = `${ownerId}/`;
  return [
    ...new Set(
      paths.filter((path): path is string => Boolean(path?.startsWith(prefix))),
    ),
  ];
}

/**
 * Finds every stored file that belongs to one pet: its photo, its checks'
 * clips, photos and voice notes, its check-ins' files and its scanned
 * cards. Read before the pet is deleted, because the rows that hold these
 * paths cascade away with it. Runs as the owner, so RLS limits every read.
 *
 * @param supabase - A client signed in as the owner.
 * @param ownerId - The signed-in owner.
 * @param petId - The pet being deleted.
 * @returns The pet's file paths in the pet-media bucket.
 * @throws Error when any read fails, so the caller can stop before
 *   deleting rows and losing track of the files.
 */
export async function petMediaPaths(
  supabase: Client,
  ownerId: string,
  petId: string,
): Promise<string[]> {
  const [pet, checks, plans, records] = await Promise.all([
    supabase
      .from("pets")
      .select("photo_path")
      .eq("owner_id", ownerId)
      .eq("id", petId)
      .maybeSingle(),
    supabase
      .from("symptom_checks")
      .select("check_media(path)")
      .eq("owner_id", ownerId)
      .eq("pet_id", petId),
    supabase
      .from("recovery_plans")
      .select("check_ins(check_in_media(path))")
      .eq("owner_id", ownerId)
      .eq("pet_id", petId),
    supabase
      .from("health_records")
      .select("source_image_path")
      .eq("owner_id", ownerId)
      .eq("pet_id", petId),
  ]);
  const failed = [pet, checks, plans, records].find((read) => read.error);
  if (failed?.error) throw new Error(failed.error.message);

  return ownedPaths(ownerId, [
    pet.data?.photo_path,
    ...(checks.data ?? []).flatMap((check) =>
      check.check_media.map((media) => media.path),
    ),
    ...(plans.data ?? []).flatMap((plan) =>
      plan.check_ins.flatMap((checkIn) =>
        checkIn.check_in_media.map((media) => media.path),
      ),
    ),
    ...(records.data ?? []).map((record) => record.source_image_path),
  ]);
}

const MAX_FOLDER_DEPTH = 4;

/**
 * Lists every file under the owner's storage prefix, recursively across
 * all subfolders (photos, checks, cards, and any nested paths). Used when
 * the whole account goes, so abandoned or nested files go too.
 *
 * @param supabase - A client signed in as the owner.
 * @param ownerId - The signed-in owner.
 * @returns Every file path under the owner's prefix.
 * @throws Error when a listing fails.
 */
export async function ownerMediaPaths(
  supabase: Client,
  ownerId: string,
): Promise<string[]> {
  const paths: string[] = [];
  const visited = new Set<string>();

  async function walk(prefix: string, depth: number): Promise<void> {
    if (depth > MAX_FOLDER_DEPTH || visited.has(prefix)) return;
    visited.add(prefix);
    const folder = `${prefix}/`;
    for (let offset = 0; ; offset += LIST_PAGE) {
      const { data, error } = await supabase.storage
        .from(PET_MEDIA_BUCKET)
        .list(prefix, { limit: LIST_PAGE, offset });
      if (error) throw new Error(error.message);
      for (const entry of data) {
        if (!entry.name) continue;
        if (entry.id) {
          paths.push(`${folder}${entry.name}`);
        } else {
          await walk(`${folder}${entry.name}`, depth + 1);
        }
      }
      if (data.length < LIST_PAGE) break;
    }
  }

  // Always check the three standard folders plus the owner root.
  for (const base of [
    ownerId,
    photoFolder(ownerId).slice(0, -1),
    checkFolder(ownerId).slice(0, -1),
    cardFolder(ownerId).slice(0, -1),
  ]) {
    await walk(base, 0);
  }
  return ownedPaths(ownerId, paths);
}

/**
 * Deletes files from the pet-media bucket in batches.
 *
 * @param supabase - A client signed in as the owner (storage policies
 *   limit deletes to their own folder).
 * @param paths - The files to delete.
 * @returns How many files couldn't be deleted (0 when all went).
 */
export async function removeMedia(
  supabase: Client,
  paths: readonly string[],
): Promise<number> {
  let failed = 0;
  for (let start = 0; start < paths.length; start += REMOVE_BATCH) {
    const batch = paths.slice(start, start + REMOVE_BATCH);
    const { error } = await supabase.storage
      .from(PET_MEDIA_BUCKET)
      .remove(batch);
    if (error) failed += batch.length;
  }
  return failed;
}
