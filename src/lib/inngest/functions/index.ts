import "server-only";

import { keepDatabaseAwake } from "./keep-alive";
import { scheduleDueReminders } from "./schedule-reminders";
import { sendReminder } from "./send-reminder";

/** Every Inngest function, served at /api/inngest. */
export const functions = [
  sendReminder,
  scheduleDueReminders,
  keepDatabaseAwake,
];
