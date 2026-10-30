import "server-only";

import {
  reminderEmail,
  sendEmail,
  type EmailOutcome,
} from "@/lib/notifications/email";
import { pushToOwner } from "@/lib/notifications/push";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ReminderChannel, ReminderKind } from "@/lib/types/records";

/*
 * Sending one reminder, from the Inngest function. There's no owner
 * session there, so these use the secret key; every query names the
 * reminder or owner it's for.
 */

/** Past this, a reminder is stale (Inngest was down) and isn't sent. */
const TOO_LATE_MS = 12 * 60 * 60 * 1000;

export interface ClaimedReminder {
  id: string;
  ownerId: string;
  petId: string;
  kind: ReminderKind;
  title: string;
  dueAt: string;
  channels: ReminderChannel[];
}

/**
 * Marks a reminder as sent, if it's still due at the time the event was
 * made for and hasn't gone out yet. The update is one statement, so when
 * two runs wake for the same reminder only one gets it back. A reminder
 * that was edited (new due time), deleted or already sent comes back as
 * null, and so does one more than 12 hours late.
 *
 * Claiming before sending means a send that fails every retry is never
 * tried again: a missed reminder is better than a repeated one.
 *
 * @param reminderId - From the event.
 * @param dueAt - The due time the event was made for.
 * @param now - The current time.
 * @returns The reminder to send, or null when there's nothing to do.
 * @throws Error when the database can't be reached, so Inngest retries.
 */
export async function claimReminder(
  reminderId: string,
  dueAt: string,
  now: Date = new Date(),
): Promise<ClaimedReminder | null> {
  if (now.getTime() - Date.parse(dueAt) > TOO_LATE_MS) return null;
  const { data, error } = await createAdminClient()
    .from("reminders")
    .update({ sent_at: now.toISOString() })
    .eq("id", reminderId)
    .eq("due_at", dueAt)
    .is("sent_at", null)
    .select("id, owner_id, pet_id, kind, title, due_at, channels")
    .maybeSingle();
  if (error) throw new Error(`Couldn't claim a reminder: ${error.message}`);
  return (
    data && {
      id: data.id,
      ownerId: data.owner_id,
      petId: data.pet_id,
      kind: data.kind,
      title: data.title,
      dueAt: data.due_at,
      channels: data.channels,
    }
  );
}

/**
 * The screen a reminder opens: the pet's check-in for a check-in, its
 * recovery plan for a dose, its Records for everything else.
 *
 * @param petId - The pet.
 * @param kind - What the reminder is for; Records when left out.
 * @returns A path on this site.
 */
export function reminderPath(petId: string, kind?: ReminderKind): string {
  const screen =
    kind === "check_in"
      ? "/recovery/check-in"
      : kind === "medication"
        ? "/recovery"
        : "/records";
  return `${screen}?pet=${petId}`;
}

/**
 * Where a reminder email's link goes (see `reminderPath`).
 *
 * @param petId - The pet.
 * @param siteUrl - NEXT_PUBLIC_SITE_URL.
 * @param kind - What the reminder is for; Records when left out.
 * @returns The full URL.
 */
export function remindersUrl(
  petId: string,
  siteUrl: string,
  kind?: ReminderKind,
): string {
  return new URL(reminderPath(petId, kind), siteUrl).toString();
}

/**
 * Emails a claimed reminder to its owner's sign-in address.
 *
 * @param reminder - From `claimReminder`.
 * @returns How the send went, or `no-address` when the account has none.
 * @throws Error when the database or Resend may work on another try.
 */
export async function emailReminder(
  reminder: ClaimedReminder,
): Promise<EmailOutcome | "no-address"> {
  const admin = createAdminClient();
  const [user, pet] = await Promise.all([
    admin.auth.admin.getUserById(reminder.ownerId),
    admin.from("pets").select("name").eq("id", reminder.petId).single(),
  ]);
  if (user.error)
    throw new Error(`Couldn't find the owner: ${user.error.message}`);
  if (pet.error) throw new Error(`Couldn't find the pet: ${pet.error.message}`);
  const to = user.data.user.email;
  if (!to) return "no-address";

  const email = reminderEmail({
    title: reminder.title,
    kind: reminder.kind,
    petName: pet.data.name,
    url: remindersUrl(
      reminder.petId,
      process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
      reminder.kind,
    ),
  });
  return sendEmail(
    to,
    email,
    `reminder-${reminder.id}-${Date.parse(reminder.dueAt)}`,
  );
}

/**
 * Pushes a claimed reminder to every browser its owner turned push on in.
 * Short, like the email, and opens the reminder's screen when tapped.
 *
 * @param reminder - From `claimReminder`.
 * @returns How many went out and how many dead subscriptions were removed.
 * @throws Error when no push went out for a reason that may pass.
 */
export async function pushReminder(
  reminder: ClaimedReminder,
): Promise<{ sent: number; removed: number }> {
  const recordKind = ["vaccine", "deworming", "wellness_visit"].includes(
    reminder.kind,
  );
  return pushToOwner(reminder.ownerId, {
    title: reminder.title,
    body: recordKind
      ? "If you haven't booked it yet, now is a good time to call your vet."
      : "Open Pawgaling to see what's due.",
    url: reminderPath(reminder.petId, reminder.kind),
    tag: `reminder-${reminder.id}`,
  });
}
