"use server";

import { z } from "zod";

import { getViewer } from "@/lib/auth/viewer";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

import { sendPush } from "./push";

// What PushSubscription.toJSON() gives in the browser.
const subscriptionSchema = z.object({
  endpoint: z.url().startsWith("https://").max(1000),
  keys: z.object({
    p256dh: z.string().min(1).max(200),
    auth: z.string().min(1).max(100),
  }),
});

export type BrowserSubscription = z.infer<typeof subscriptionSchema>;

async function ownerId(): Promise<string | null> {
  const viewer = await getViewer();
  return viewer?.kind === "owner" ? viewer.userId : null;
}

// Unsent reminders list push as a channel only while the owner has a
// browser to send it to, so Records shows the truth.
async function setPushChannel(owner: string, on: boolean): Promise<void> {
  const { error } = await createAdminClient()
    .from("reminders")
    .update({ channels: on ? ["email", "push"] : ["email"] })
    .eq("owner_id", owner)
    .is("sent_at", null);
  if (error) console.error("Couldn't update reminder channels", error);
}

/**
 * Saves this browser's push subscription for the signed-in owner. An
 * endpoint belongs to one browser, so if another account turned push on
 * here before, that row moves to this owner: a device never gets someone
 * else's reminders.
 *
 * @param input - The browser's subscription, checked here.
 * @returns Whether it was saved.
 */
export async function savePushSubscription(
  input: BrowserSubscription,
): Promise<boolean> {
  const owner = await ownerId();
  const parsed = subscriptionSchema.safeParse(input);
  if (!owner || !parsed.success) return false;
  const { endpoint, keys } = parsed.data;

  // With the secret key, since the old row may be another owner's.
  const admin = createAdminClient();
  const removed = await admin
    .from("push_subscriptions")
    .delete()
    .eq("endpoint", endpoint);
  if (removed.error) return false;
  const { error } = await admin.from("push_subscriptions").insert({
    owner_id: owner,
    endpoint,
    p256dh: keys.p256dh,
    auth: keys.auth,
  });
  if (error) return false;
  await setPushChannel(owner, true);
  return true;
}

/**
 * Forgets this browser's push subscription. When it was the owner's last
 * one, their reminders go back to email only.
 *
 * @param endpoint - The browser's push endpoint.
 */
export async function removePushSubscription(endpoint: string): Promise<void> {
  const owner = await ownerId();
  if (!owner) return;
  const supabase = await createClient();
  await supabase
    .from("push_subscriptions")
    .delete()
    .eq("owner_id", owner)
    .eq("endpoint", endpoint);
  const { count } = await supabase
    .from("push_subscriptions")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", owner);
  if (count === 0) await setPushChannel(owner, false);
}

/**
 * Sends a test notification to this browser, so the owner can see push
 * works before a real reminder is due.
 *
 * @param endpoint - The browser's push endpoint; must be the owner's.
 * @returns `sent`, `gone` (the browser dropped it; turn push on again) or
 *   `failed`.
 */
export async function sendTestPush(
  endpoint: string,
): Promise<"sent" | "gone" | "failed"> {
  const owner = await ownerId();
  if (!owner) return "failed";
  const supabase = await createClient();
  const { data } = await supabase
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth")
    .eq("owner_id", owner)
    .eq("endpoint", endpoint)
    .maybeSingle();
  if (!data) return "gone";
  try {
    const { sent, gone } = await sendPush([data], {
      title: "Pawgaling reminders are on",
      body: "Vaccine, deworming and vet visit reminders will show up here.",
      url: "/records",
      tag: "pawgaling-test",
    });
    if (gone.length > 0) {
      await supabase
        .from("push_subscriptions")
        .delete()
        .eq("endpoint", endpoint);
      return "gone";
    }
    return sent > 0 ? "sent" : "failed";
  } catch (error) {
    console.error("Test push failed", error);
    return "failed";
  }
}
