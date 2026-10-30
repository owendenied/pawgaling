import "server-only";

import { claimReminder, emailReminder } from "@/lib/reminders/deliver";

import { inngest, reminderDue } from "../client";

/**
 * Sends one reminder at its time: sleeps until it's due, claims it (so it
 * goes out once, and not at all if it was edited or deleted meanwhile),
 * then emails the owner. Each step retries on its own.
 */
export const sendReminder = inngest.createFunction(
  { id: "send-reminder", triggers: [reminderDue] },
  async ({ event, step }) => {
    const { reminderId, dueAt } = event.data;
    await step.sleepUntil("wait-until-due", dueAt);

    const reminder = await step.run("claim", () =>
      claimReminder(reminderId, dueAt),
    );
    if (!reminder) return { status: "skipped" };

    const email = await step.run("email", () => emailReminder(reminder));
    return { status: "sent", email };
  },
);
