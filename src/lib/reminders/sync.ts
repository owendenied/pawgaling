import "server-only";

import { healthRecordFromRow, reminderFromRow } from "@/lib/data/rows";
import { createClient } from "@/lib/supabase/server";
import type { ReminderChannel } from "@/lib/types/records";

import { diffReminders, planReminders } from "./plan";
import { scheduleReminders, SCHEDULE_AHEAD_MS } from "./schedule";

/**
 * Brings a pet's record reminders in line with its records, after a
 * record is added, edited, deleted or scanned, and schedules any due in
 * the next 36 hours (later ones wait for the daily job). Runs as the
 * owner, so RLS keeps it to their own pet. A failure is logged, never
 * thrown: the record is already saved, and the next save fixes the
 * reminders.
 *
 * @param ownerId - The signed-in owner.
 * @param petId - The pet whose records changed.
 * @param now - The current time; reminders already due are left out.
 */
export async function syncPetReminders(
  ownerId: string,
  petId: string,
  now: Date = new Date(),
): Promise<void> {
  try {
    const supabase = await createClient();
    const [pet, records, reminders, browsers] = await Promise.all([
      supabase
        .from("pets")
        .select("name")
        .eq("owner_id", ownerId)
        .eq("id", petId)
        .single(),
      supabase
        .from("health_records")
        .select("*")
        .eq("owner_id", ownerId)
        .eq("pet_id", petId),
      supabase
        .from("reminders")
        .select("*")
        .eq("owner_id", ownerId)
        .eq("pet_id", petId)
        .not("health_record_id", "is", null),
      supabase
        .from("push_subscriptions")
        .select("id", { count: "exact", head: true })
        .eq("owner_id", ownerId),
    ]);
    if (pet.error) throw pet.error;
    if (records.error) throw records.error;
    if (reminders.error) throw reminders.error;

    // Email always; push too once the owner turned it on in a browser.
    const channels: ReminderChannel[] =
      (browsers.count ?? 0) > 0 ? ["email", "push"] : ["email"];
    const changes = diffReminders(
      reminders.data.map(reminderFromRow),
      planReminders(pet.data.name, records.data.map(healthRecordFromRow), now),
      channels,
    );

    if (changes.remove.length > 0) {
      const { error } = await supabase
        .from("reminders")
        .delete()
        .eq("owner_id", ownerId)
        .in("id", changes.remove);
      if (error) throw error;
    }
    for (const { id, kind, title } of changes.update) {
      const { error } = await supabase
        .from("reminders")
        .update({ kind, title, channels })
        .eq("owner_id", ownerId)
        .eq("id", id);
      if (error) throw error;
    }
    if (changes.insert.length > 0) {
      // Two saves at once may plan the same reminder; the unique index on
      // (health_record_id, due_at) keeps only one.
      const { error } = await supabase.from("reminders").upsert(
        changes.insert.map((reminder) => ({
          pet_id: petId,
          health_record_id: reminder.healthRecordId,
          kind: reminder.kind,
          title: reminder.title,
          due_at: reminder.dueAt,
          channels,
        })),
        { onConflict: "health_record_id,due_at", ignoreDuplicates: true },
      );
      if (error) throw error;
    }
  } catch (error) {
    console.error("Couldn't update reminders", error);
    return;
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("reminders")
      .select("id, due_at")
      .eq("owner_id", ownerId)
      .eq("pet_id", petId)
      .is("sent_at", null)
      .gt("due_at", now.toISOString())
      .lte("due_at", new Date(now.getTime() + SCHEDULE_AHEAD_MS).toISOString());
    if (error) throw error;
    await scheduleReminders(
      data.map((row) => ({ id: row.id, dueAt: row.due_at })),
      now,
    );
  } catch (error) {
    // Usually the Inngest dev server isn't running; the daily job still
    // picks these up if they're due after its next run.
    console.error("Couldn't schedule reminders", error);
  }
}
