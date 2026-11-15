"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { getViewer } from "@/lib/auth/viewer";
import { manilaDay } from "@/lib/format/dates";
import { removeCardIfUnused } from "@/lib/records/cards";
import { syncPetReminders } from "@/lib/reminders/sync";
import { createClient } from "@/lib/supabase/server";
import { idSchema } from "@/lib/types/common";
import { recordFieldsSchema, type RecordFields } from "@/lib/types/records";

/** Shown when saving fails; a success redirects back to Records instead. */
export type RecordActionResult = { error: string };

const NOT_SAVED = "We couldn't save that. Check your connection and try again.";

// The demo's forms never call these, but actions are public endpoints, so
// the demo and signed-out visitors get a plain answer instead of a crash.
async function ownerId(): Promise<string | null> {
  const viewer = await getViewer();
  return viewer?.kind === "owner" ? viewer.userId : null;
}

const saveRecordSchema = z.object({
  petId: idSchema,
  /** Null to add a new record. */
  recordId: idSchema.nullable(),
  fields: recordFieldsSchema,
});

/**
 * Adds a record to one of the owner's pets, or updates one of their
 * records, then brings that pet's reminders up to date and opens its
 * Records. Row-level security and the composite foreign key keep both to
 * the owner's own pets.
 *
 * @param input - The pet, the record to change (null to add one) and the
 *   fields; all checked again here, since they come from the browser.
 * @returns An error to show; on success it redirects instead.
 */
export async function saveRecord(input: {
  petId: string;
  recordId: string | null;
  fields: RecordFields;
}): Promise<RecordActionResult> {
  const owner = await ownerId();
  if (!owner) return { error: "Sign in to save records." };
  const parsed = saveRecordSchema.safeParse(input);
  const { petId, recordId, fields } = parsed.data ?? {};
  if (!petId || !fields || fields.givenOn > manilaDay(new Date())) {
    return {
      error: "Some details don't look right. Check them and try again.",
    };
  }

  const supabase = await createClient();
  const columns = {
    kind: fields.kind,
    name: fields.name,
    given_on: fields.givenOn,
    next_due_on: fields.nextDueOn,
  };
  if (recordId) {
    const { data, error } = await supabase
      .from("health_records")
      .update(columns)
      .eq("owner_id", owner)
      .eq("pet_id", petId)
      .eq("id", recordId)
      .select("id")
      .maybeSingle();
    if (error) return { error: NOT_SAVED };
    if (!data) return { error: "That record was deleted." };
  } else {
    const { error } = await supabase
      .from("health_records")
      .insert({ ...columns, pet_id: petId });
    if (error) return { error: NOT_SAVED };
  }
  await syncPetReminders(owner, petId);
  redirect(`/records?pet=${petId}&done=saved`);
}

/**
 * Deletes one of the owner's records, then opens that pet's Records. A
 * scanned card photo goes too once its last record is deleted.
 *
 * @param recordId - The record.
 * @returns An error to show; on success it redirects instead.
 */
export async function deleteRecord(
  recordId: string,
): Promise<RecordActionResult> {
  const owner = await ownerId();
  if (!owner) return { error: "Sign in to change records." };
  if (!idSchema.safeParse(recordId).success) {
    return { error: "That record was deleted." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("health_records")
    .delete()
    .eq("owner_id", owner)
    .eq("id", recordId)
    .select("pet_id, source_image_path")
    .maybeSingle();
  if (error) {
    return {
      error: "We couldn't delete that. Check your connection and try again.",
    };
  }
  if (!data) return { error: "That record was already deleted." };
  if (data.source_image_path) {
    await removeCardIfUnused(owner, data.source_image_path);
  }
  await syncPetReminders(owner, data.pet_id);
  redirect(`/records?pet=${data.pet_id}&done=deleted`);
}
