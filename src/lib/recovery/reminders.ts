import "server-only";

import { scheduleReminders } from "@/lib/reminders/schedule";
import { createClient } from "@/lib/supabase/server";
import type { ReminderChannel } from "@/lib/types/records";

import { doseTimes } from "./schedule";

// Email always; push too once the owner turned it on in a browser.
async function reminderChannels(ownerId: string): Promise<ReminderChannel[]> {
  const supabase = await createClient();
  const browsers = await supabase
    .from("push_subscriptions")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", ownerId);
  return (browsers.count ?? 0) > 0 ? ["email", "push"] : ["email"];
}

/**
 * Gives each new check-in its own reminder, through the same email and
 * push sending as record reminders, and schedules the ones due in the
 * next 36 hours (the daily job takes the rest). Runs as the owner. A
 * failure is logged, never thrown: the plan and its check-ins are saved,
 * and the plan page shows when each is due.
 *
 * @param ownerId - The signed-in owner.
 * @param pet - The pet the plan is for.
 * @param checkIns - The check-ins just scheduled.
 */
export async function remindCheckIns(
  ownerId: string,
  pet: { id: string; name: string },
  checkIns: readonly { id: string; due_at: string }[],
): Promise<void> {
  if (checkIns.length === 0) return;
  try {
    const supabase = await createClient();
    const channels = await reminderChannels(ownerId);

    const { data, error } = await supabase
      .from("reminders")
      .insert(
        checkIns.map((checkIn) => ({
          pet_id: pet.id,
          check_in_id: checkIn.id,
          kind: "check_in" as const,
          title: `Time for ${pet.name}'s check-in`,
          due_at: checkIn.due_at,
          channels,
        })),
      )
      .select("id, due_at");
    if (error) throw error;
    await scheduleReminders(
      data.map((row) => ({ id: row.id, dueAt: row.due_at })),
    );
  } catch (error) {
    console.error("Couldn't remind the check-ins", error);
  }
}

/**
 * Gives each upcoming dose of a new medicine its own reminder (see
 * `doseTimes`), through the same sending as check-in reminders, and
 * schedules those due in the next 36 hours. Runs as the owner. A failure
 * is logged, never thrown: the medicine is saved and its doses show on
 * the plan.
 *
 * @param ownerId - The signed-in owner.
 * @param pet - The pet the medicine is for.
 * @param medication - The medicine just saved.
 */
export async function remindDoses(
  ownerId: string,
  pet: { id: string; name: string },
  medication: {
    id: string;
    name: string;
    doseTimes: readonly string[];
    startOn: string;
    endOn: string | null;
  },
): Promise<void> {
  const times = doseTimes(medication, new Date());
  if (times.length === 0) return;
  try {
    const supabase = await createClient();
    const channels = await reminderChannels(ownerId);
    const title = `Time for ${pet.name}'s ${medication.name}`.slice(0, 120);
    const { data, error } = await supabase
      .from("reminders")
      .insert(
        times.map((dueAt) => ({
          pet_id: pet.id,
          medication_id: medication.id,
          kind: "medication" as const,
          title,
          due_at: dueAt,
          channels,
        })),
      )
      .select("id, due_at");
    if (error) throw error;
    await scheduleReminders(
      data.map((row) => ({ id: row.id, dueAt: row.due_at })),
    );
  } catch (error) {
    console.error("Couldn't remind the doses", error);
  }
}
