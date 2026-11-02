import "server-only";

import { cron } from "inngest";

import { reminderEvent, SCHEDULE_AHEAD_MS } from "@/lib/reminders/schedule";
import { createAdminClient } from "@/lib/supabase/admin";

import { inngest } from "../client";

/**
 * Every midnight in Manila, sends one event per reminder due in the next
 * 36 hours. The free plan caps a run at 30 days, so reminders a year out
 * can't each sleep from the start; this hands them to send-reminder once
 * they're close.
 */
export const scheduleDueReminders = inngest.createFunction(
  {
    id: "schedule-due-reminders",
    triggers: [cron("TZ=Asia/Manila 0 0 * * *")],
  },
  async ({ step }) => {
    const due = await step.run("find-due-reminders", async () => {
      const now = new Date();
      const { data, error } = await createAdminClient()
        .from("reminders")
        .select("id, due_at")
        .is("sent_at", null)
        .gt("due_at", now.toISOString())
        .lte(
          "due_at",
          new Date(now.getTime() + SCHEDULE_AHEAD_MS).toISOString(),
        );
      if (error) throw new Error(`Couldn't read reminders: ${error.message}`);
      return data.map((row) => ({ id: row.id, dueAt: row.due_at }));
    });

    // The step already picked the window, so the events don't depend on
    // the time this line runs (Inngest replays the function per step).
    if (due.length > 0) {
      await step.sendEvent("send-due-reminders", due.map(reminderEvent));
    }
    return { scheduled: due.length };
  },
);
