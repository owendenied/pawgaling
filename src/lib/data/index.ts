import "server-only";

import { requireViewer } from "@/lib/auth/viewer";
import { createMockData } from "@/lib/mock";
import { createClient } from "@/lib/supabase/server";
import type { Pet } from "@/lib/types/pet";
import type { HealthRecord, Reminder } from "@/lib/types/records";
import type { CheckIn, RecoveryPlan } from "@/lib/types/recovery";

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
 * Recovery plans and their check-ins. Only the demo has any until the
 * recovery tables arrive with the recovery feature.
 *
 * @returns The plans and check-ins.
 */
export async function getRecovery(): Promise<{
  plans: RecoveryPlan[];
  checkIns: CheckIn[];
}> {
  const viewer = await requireViewer();
  if (viewer.kind === "owner") return { plans: [], checkIns: [] };
  const { plans, checkIns } = createMockData();
  return { plans, checkIns };
}
