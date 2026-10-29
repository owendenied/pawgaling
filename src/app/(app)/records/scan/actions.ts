"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { aiMode } from "@/lib/ai/models";
import {
  cleanRecordScan,
  mockRecordScan,
  scanRecordCard,
  type ScannedRecord,
} from "@/lib/ai/pipelines/record-scan";
import { AiUnavailableError, type AiUnavailableReason } from "@/lib/ai/router";
import type { RecordScanOutput } from "@/lib/ai/schemas/record-scan";
import { getViewer } from "@/lib/auth/viewer";
import { manilaDay } from "@/lib/format/dates";
import { PET_MEDIA_BUCKET, photoFolder } from "@/lib/media/storage";
import { removeCardIfUnused } from "@/lib/records/cards";
import { createClient } from "@/lib/supabase/server";
import { idSchema, storagePathSchema } from "@/lib/types/common";
import { recordFieldsSchema, type RecordFields } from "@/lib/types/records";

// Mock answers wait a moment, so the reading screen shows as it will with
// a real call.
const MOCK_DELAY_MS = 1500;

const readCardSchema = z.object({
  petId: idSchema,
  /** Null in the demo, where nothing is uploaded. */
  photoPath: storagePathSchema.nullable(),
});

export type CardReading =
  | { status: "found"; items: ScannedRecord[]; partlyUnreadable: boolean }
  | { status: "empty" }
  | { status: AiUnavailableReason };

/**
 * Reads the lines on a vaccine or deworming card photo. The demo, mock
 * mode and a missing photo answer from the recorded fixture; otherwise
 * the server reads the photo from storage and asks Gemini once (see
 * docs/pipelines.md). Nothing is saved here: the owner checks every line
 * first.
 *
 * @param input - The pet and the uploaded card photo's path.
 * @returns The cleaned lines, or why there are none.
 */
export async function readCard(input: {
  petId: string;
  photoPath: string | null;
}): Promise<CardReading> {
  const viewer = await getViewer();
  const parsed = readCardSchema.safeParse(input);
  if (!viewer || !parsed.success) return { status: "error" };
  const { petId, photoPath } = parsed.data;

  let output: RecordScanOutput;
  if (viewer.kind === "demo" || aiMode() === "mock" || photoPath === null) {
    await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
    output = mockRecordScan();
  } else {
    if (!photoPath.startsWith(photoFolder(viewer.userId, "cards"))) {
      return { status: "error" };
    }
    const supabase = await createClient();
    const [pet, photo] = await Promise.all([
      supabase
        .from("pets")
        .select("species, breed, is_mixed_breed, birth_date")
        .eq("owner_id", viewer.userId)
        .eq("id", petId)
        .maybeSingle(),
      supabase.storage.from(PET_MEDIA_BUCKET).download(photoPath),
    ]);
    if (!pet.data || photo.error) return { status: "error" };
    try {
      output = await scanRecordCard({
        ownerId: viewer.userId,
        pet: {
          species: pet.data.species,
          breed: pet.data.breed,
          isMixedBreed: pet.data.is_mixed_breed,
          birthDate: pet.data.birth_date,
        },
        photo: new Uint8Array(await photo.data.arrayBuffer()),
      });
    } catch (caught) {
      if (caught instanceof AiUnavailableError) {
        return { status: caught.reason };
      }
      console.error(caught);
      return { status: "error" };
    }
  }

  const scan = cleanRecordScan(output, manilaDay(new Date()));
  return scan.items.length === 0
    ? { status: "empty" }
    : { status: "found", ...scan };
}

const saveScanSchema = z.object({
  petId: idSchema,
  photoPath: storagePathSchema.nullable(),
  records: z.array(recordFieldsSchema).min(1).max(30),
});

/**
 * Saves the lines the owner checked, as records from a scan that point at
 * the card photo, then opens that pet's Records.
 *
 * @param input - The pet, the card photo's path and the checked lines;
 *   all checked again here, since they come from the browser.
 * @returns An error to show; on success it redirects instead.
 */
export async function saveScannedRecords(input: {
  petId: string;
  photoPath: string | null;
  records: RecordFields[];
}): Promise<{ error: string }> {
  const viewer = await getViewer();
  if (viewer?.kind !== "owner") return { error: "Sign in to save records." };
  const parsed = saveScanSchema.safeParse(input);
  const today = manilaDay(new Date());
  if (
    !parsed.success ||
    parsed.data.records.some((record) => record.givenOn > today) ||
    (parsed.data.photoPath !== null &&
      !parsed.data.photoPath.startsWith(photoFolder(viewer.userId, "cards")))
  ) {
    return { error: "Some lines don't look right. Check them and try again." };
  }
  const { petId, photoPath, records } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.from("health_records").insert(
    records.map((record) => ({
      pet_id: petId,
      kind: record.kind,
      name: record.name,
      given_on: record.givenOn,
      next_due_on: record.nextDueOn,
      source: "scan" as const,
      source_image_path: photoPath,
    })),
  );
  if (error) {
    return {
      error: "We couldn't save these. Check your connection and try again.",
    };
  }
  redirect(`/records?pet=${petId}`);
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
