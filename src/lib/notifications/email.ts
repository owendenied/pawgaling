import "server-only";

import { Resend } from "resend";

import type { ReminderKind } from "@/lib/types/records";

/*
 * Reminder emails through Resend. Until a sending domain is verified,
 * Resend only delivers from its test address to the Resend account's own
 * email, so EMAIL_FROM stays empty and Settings tells owners so.
 */

const TEST_SENDER = "Pawgaling <onboarding@resend.dev>";

/**
 * Whether reminder emails still go out from Resend's test address, which
 * only reaches the team's own inbox.
 *
 * @param env - The environment; defaults to `process.env`.
 * @returns True until EMAIL_FROM is set to a verified address.
 */
export function emailInTesting(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return !env.EMAIL_FROM?.trim();
}

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

// Pet names and titles are typed by owners; never let them become HTML.
function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => ESCAPES[char]);
}

export interface ReminderEmailInput {
  title: string;
  kind: ReminderKind;
  petName: string;
  /** Where the button goes, e.g. the pet's Records or check-in. */
  url: string;
}

function nextStep(kind: ReminderKind, petName: string): string {
  switch (kind) {
    case "vaccine":
    case "deworming":
    case "wellness_visit":
      return `If you haven't booked it yet, now is a good time to call your vet. After the visit, add it to ${petName}'s records so the next reminder is right.`;
    case "check_in":
      return `Open Pawgaling for ${petName}'s quick check-in.`;
    case "medication":
      return `Open Pawgaling to log ${petName}'s dose.`;
  }
}

/**
 * A reminder email's subject and body, as HTML and plain text. Plain and
 * short, in the app's neutral voice, with the companion-not-a-vet line.
 * Email clients don't read our CSS, so the brand tokens are written out
 * as hex (cloud, ink, ube, ube-ink, line, muted).
 *
 * @param input - The reminder, the pet's name and the link.
 * @returns The subject, HTML and text.
 */
// Strip CR/LF control characters so owner-typed names can't break email headers.
function cleanSubject(text: string): string {
  return text.replace(/[\r\n]+/g, " ").trim();
}

function assertHttpUrl(raw: string): string {
  const parsed = new URL(raw);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Reminder email link must use http or https");
  }
  return parsed.toString();
}

export function reminderEmail(input: ReminderEmailInput): {
  subject: string;
  html: string;
  text: string;
} {
  const title = cleanSubject(input.title);
  const url = assertHttpUrl(input.url);
  const { kind, petName } = input;
  const step = nextStep(kind, petName);
  const recovery = kind === "check_in" || kind === "medication";
  const button =
    kind === "check_in"
      ? `Open ${petName}'s check-in`
      : kind === "medication"
        ? `Open ${petName}'s recovery plan`
        : `Open ${petName}'s records`;
  const footer =
    "Pawgaling supports, but does not replace, care from a licensed veterinarian.";
  const why = recovery
    ? `You're getting this because ${petName} has a recovery plan in Pawgaling.`
    : `You're getting this because you keep ${petName}'s records in Pawgaling.`;

  const text = `${title}.\n\n${step}\n\n${button}: ${url}\n\n${footer}\n${why}\n`;
  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#F7F5FB;color:#2B2840;font-family:Nunito,Arial,sans-serif;">
    <div style="max-width:480px;margin:0 auto;background:#FFFFFF;border:2px solid #E5E1EE;border-radius:20px;padding:24px;">
      <p style="margin:0 0 4px;font-weight:800;color:#4C2BB0;">Pawgaling</p>
      <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;">${escapeHtml(title)}</h1>
      <p style="margin:0 0 24px;font-size:16px;line-height:1.5;">${escapeHtml(step)}</p>
      <a href="${escapeHtml(url)}" style="display:inline-block;background:#7A4FF0;color:#FFFFFF;font-weight:800;text-decoration:none;padding:12px 20px;border-radius:16px;">${escapeHtml(button)}</a>
      <p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:#615C76;">${escapeHtml(footer)}<br />${escapeHtml(why)}</p>
    </div>
  </body>
</html>
`;
  return { subject: title, html, text };
}

/**
 * How a send went:
 * - `sent`: Resend accepted it.
 * - `restricted`: Resend's test mode refused an address other than the
 *   team's own; expected until a domain is verified.
 * - `rejected`: refused for another reason that retrying won't fix.
 * - `not-configured`: no RESEND_API_KEY, e.g. in CI.
 */
export type EmailOutcome =
  "sent" | "restricted" | "rejected" | "not-configured";

/**
 * Sends one reminder email. Errors worth retrying (rate limits, Resend
 * being down) are thrown, so the Inngest step retries; the idempotency
 * key makes a retry that already went through a no-op.
 *
 * @param to - The owner's email address.
 * @param email - From `reminderEmail`.
 * @param idempotencyKey - The same for every try of one reminder.
 * @returns How the send went.
 * @throws Error when Resend may accept the email on another try.
 */
export async function sendEmail(
  to: string,
  email: { subject: string; html: string; text: string },
  idempotencyKey: string,
): Promise<EmailOutcome> {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return "not-configured";
  const { error } = await new Resend(key).emails.send(
    {
      from: process.env.EMAIL_FROM?.trim() || TEST_SENDER,
      to,
      subject: email.subject,
      html: email.html,
      text: email.text,
    },
    { idempotencyKey },
  );
  if (!error) return "sent";
  const status = error.statusCode ?? 500;
  if (status === 429 || status >= 500) {
    throw new Error(`Resend: ${error.name}: ${error.message}`);
  }
  // In test mode Resend answers 403 for any address but the account's own.
  if (status === 403 && /testing emails/i.test(error.message)) {
    return "restricted";
  }
  console.error(`Resend refused a reminder: ${error.name}: ${error.message}`);
  return "rejected";
}
