import "server-only";

import { requireViewer } from "@/lib/auth/viewer";
import { createMockData } from "@/lib/mock";
import { createClient } from "@/lib/supabase/server";
import { idSchema } from "@/lib/types/common";
import type { Pet } from "@/lib/types/pet";
import type { HealthRecord, Reminder } from "@/lib/types/records";

import { healthRecordFromRow, petFromRow, reminderFromRow } from "./rows";

/*
 * What screens read, for whoever is viewing: the sample pets in the demo
 * (or when Supabase isn't set up), the owner's own rows otherwise. Screens
 * call these instead of createMockData, so they never need to know which.
 * Row-level security limits every query to the owner; the owner_id
 * filters also let Postgres use the indexes.
 */

/**
 * The viewer's pets, oldest first.
 *
 * @returns The pets; empty for an owner who hasn't added one yet.
 * @throws Error when the database can't be read.
 */
export async function getPets(): Promise<Pet[]> {
  const viewer = await requireViewer();
  if (viewer.kind === "demo") return createMockData().pets;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pets")
    .select("*")
    .eq("owner_id", viewer.userId)
    .order("created_at");
  if (error) throw new Error(`Couldn't load pets: ${error.message}`);
  return data.map(petFromRow);
}

/**
 * One pet's health records and reminders.
 *
 * @param petId - The pet, from `getPets`.
 * @returns Records and reminders in no particular order; screens sort them.
 * @throws Error when the database can't be read.
 */
export async function getPetRecords(
  petId: string,
): Promise<{ healthRecords: HealthRecord[]; reminders: Reminder[] }> {
  const viewer = await requireViewer();
  if (viewer.kind === "demo") {
    const data = createMockData();
    return {
      healthRecords: data.healthRecords.filter((r) => r.petId === petId),
      reminders: data.reminders.filter((r) => r.petId === petId),
    };
  }

  const supabase = await createClient();
  const [records, reminders] = await Promise.all([
    supabase
      .from("health_records")
      .select("*")
      .eq("owner_id", viewer.userId)
      .eq("pet_id", petId),
    supabase
      .from("reminders")
      .select("*")
      .eq("owner_id", viewer.userId)
      .eq("pet_id", petId),
  ]);
  if (records.error) {
    throw new Error(`Couldn't load records: ${records.error.message}`);
  }
  if (reminders.error) {
    throw new Error(`Couldn't load reminders: ${reminders.error.message}`);
  }
  return {
    healthRecords: records.data.map(healthRecordFromRow),
    reminders: reminders.data.map(reminderFromRow),
  };
}

/**
 * One health record, for editing it.
 *
 * @param recordId - The record's id, from the URL.
 * @returns The record, or null when it doesn't exist or isn't the viewer's.
 * @throws Error when the database can't be read.
 */
export async function getRecord(
  recordId: string,
): Promise<HealthRecord | null> {
  const viewer = await requireViewer();
  if (viewer.kind === "demo") {
    return (
      createMockData().healthRecords.find((r) => r.id === recordId) ?? null
    );
  }
  // Postgres rejects a malformed uuid with an error, not an empty result.
  if (!idSchema.safeParse(recordId).success) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("health_records")
    .select("*")
    .eq("owner_id", viewer.userId)
    .eq("id", recordId)
    .maybeSingle();
  if (error) throw new Error(`Couldn't load the record: ${error.message}`);
  return data && healthRecordFromRow(data);
}

// Recovery plans, check-ins, medicines and dose logs: see recovery.ts.
