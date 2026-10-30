import "server-only";

import { inngest, reminderDue } from "@/lib/inngest/client";

/**
 * How far ahead reminders get their event: past the next daily scheduling
 * run (midnight Manila), with room to spare if that run is late.
 */
export const SCHEDULE_AHEAD_MS = 36 * 60 * 60 * 1000;

/**
 * The event for one reminder. Its id names the reminder and its due time,
 * so Inngest drops a repeat sent within a day (from the daily job and a
 * record save, say); `claimReminder` covers the rest.
 *
 * @param reminder - An unsent reminder and its due time.
 * @returns The event to send.
 */
export function reminderEvent(reminder: { id: string; dueAt: string }) {
  return reminderDue.create(
    { reminderId: reminder.id, dueAt: reminder.dueAt },
    { id: `reminder-${reminder.id}-${Date.parse(reminder.dueAt)}` },
  );
}

/**
 * The events for reminders due soon.
 *
 * @param reminders - Unsent reminders, with their due times.
 * @param now - The current time.
 * @returns One event per reminder due after now and within 36 hours.
 */
export function reminderEvents(
  reminders: readonly { id: string; dueAt: string }[],
  now: Date,
) {
  return reminders
    .filter((reminder) => {
      const due = Date.parse(reminder.dueAt);
      return due > now.getTime() && due <= now.getTime() + SCHEDULE_AHEAD_MS;
    })
    .map(reminderEvent);
}

/**
 * Sends the events for reminders due soon, so a reminder saved for later
 * today or tomorrow doesn't wait for the next daily run.
 *
 * @param reminders - Unsent reminders, with their due times.
 * @param now - The current time.
 * @returns How many events were sent.
 * @throws Error when Inngest can't be reached.
 */
export async function scheduleReminders(
  reminders: readonly { id: string; dueAt: string }[],
  now: Date = new Date(),
): Promise<number> {
  const events = reminderEvents(reminders, now);
  if (events.length > 0) await inngest.send(events);
  return events.length;
}
