import "server-only";

import {
  claimReminder,
  emailReminder,
  pushReminder,
} from "@/lib/reminders/deliver";

import { inngest, reminderDue } from "../client";

/**
 * Sends one reminder at its time: sleeps until it's due, claims it (so it
 * goes out once, and not at all if it was edited or deleted meanwhile),
 * then emails the owner and, when they turned it on, pushes to their
 * browsers. Email and push run side by side, each retrying on its own, so
 * one failing never holds up the other.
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

    const [email, push] = await Promise.all([
      step.run("email", () => emailReminder(reminder)),
      reminder.channels.includes("push")
        ? step.run("push", () => pushReminder(reminder))
        : null,
    ]);
    return { status: "sent", email, push };
  },
);
