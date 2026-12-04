import { eventType, Inngest } from "inngest";
import { z } from "zod";

import { dateTimeSchema, idSchema } from "@/lib/types/common";

/**
 * The Inngest client for scheduled and delayed work. Locally it talks to
 * the Inngest dev server (`INNGEST_DEV=1`, `pnpm inngest:dev`); deployed,
 * to Inngest Cloud with INNGEST_EVENT_KEY and INNGEST_SIGNING_KEY.
 */
export const inngest = new Inngest({
  id: "pawgaling",
  // Never allow INNGEST_DEV to disable HMAC signature verification in production.
  isDev:
    process.env.NODE_ENV !== "production" && Boolean(process.env.INNGEST_DEV),
});

/**
 * One reminder to send at its time. Each reminder is its own event, and
 * the free plan caps a run at 30 days, so events are only sent for
 * reminders due within a day and a half (see reminderEvents).
 */
export const reminderDue = eventType("pawgaling/reminder.due", {
  schema: z.object({
    reminderId: idSchema,
    /** The due time the event was made for; a moved reminder won't match. */
    dueAt: dateTimeSchema,
  }),
});
