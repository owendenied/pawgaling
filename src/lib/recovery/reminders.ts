import "server-only";

import { scheduleReminders } from "@/lib/reminders/schedule";
import { createClient } from "@/lib/supabase/server";
import type { ReminderChannel } from "@/lib/types/records";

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
    const browsers = await supabase
      .from("push_subscriptions")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", ownerId);
    // Email always; push too once the owner turned it on in a browser.
    const channels: ReminderChannel[] =
      (browsers.count ?? 0) > 0 ? ["email", "push"] : ["email"];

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
