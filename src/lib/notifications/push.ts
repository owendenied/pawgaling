import "server-only";

import webpush, { WebPushError } from "web-push";

import { createAdminClient } from "@/lib/supabase/admin";

/*
 * Web push, the extra reminder channel. The browser keeps a subscription
 * (an endpoint at its push service plus two keys); the server signs each
 * message with the VAPID key pair so the push service knows it's us.
 */

/** What the service worker shows (public/sw.js). */
export interface PushMessage {
  title: string;
  body: string;
  /** A path in the app, opened when the notification is tapped. */
  url: string;
  /** A newer notification with the same tag replaces the older one. */
  tag: string;
}

export interface StoredSubscription {
  endpoint: string;
  p256dh: string;
  auth: string;
}

// A reminder that waits more than half a day at the push service is stale.
const TTL_SECONDS = 12 * 60 * 60;
const PUSH_TIMEOUT_MS = 10_000;
const MAX_ENDPOINT_LENGTH = 1000;

const EXACT_PUSH_HOSTS = new Set([
  "fcm.googleapis.com",
  "android.googleapis.com",
  "updates.push.services.mozilla.com",
  "push.services.mozilla.com",
  "web.push.apple.com",
]);

const SUFFIX_PUSH_HOSTS = [
  /^[a-z0-9-]+\.push\.apple\.com$/,
  /^[a-z0-9-]+\.notify\.windows\.com$/,
  /^[a-z0-9-]+\.push\.samsungosp\.com$/,
];

/**
 * Checks whether a push subscription endpoint points to a recognized browser
 * Web Push service over default-port HTTPS. Rejects private IPs, localhost,
 * arbitrary hosts, custom ports, and embedded credentials to prevent SSRF.
 *
 * @param raw - The candidate `PushSubscription.endpoint` URL.
 * @returns True only for standard browser push endpoints.
 */
export function isAllowedPushEndpoint(raw: string): boolean {
  if (raw.length === 0 || raw.length > MAX_ENDPOINT_LENGTH) return false;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  if (url.username !== "" || url.password !== "" || url.port !== "") {
    return false;
  }
  const host = url.hostname.toLowerCase();
  if (!host || host.endsWith(".")) return false;
  if (EXACT_PUSH_HOSTS.has(host)) return true;
  return SUFFIX_PUSH_HOSTS.some((pattern) => pattern.test(host));
}

function vapidDetails() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject = process.env.VAPID_SUBJECT?.trim();
  return publicKey && privateKey && subject
    ? { publicKey, privateKey, subject }
    : null;
}

/**
 * Whether this copy of the app can send push: the VAPID keys and contact
 * are set.
 *
 * @returns True when push can be sent.
 */
export function pushConfigured(): boolean {
  return vapidDetails() !== null;
}

/**
 * Sends one message to each subscription.
 *
 * @param subscriptions - Where to send it.
 * @param message - The notification.
 * @returns How many went out, and the endpoints the push service says are
 *   gone (404 or 410), which should be deleted.
 * @throws Error when none went out for a reason that may pass (the push
 *   service was down), so the Inngest step retries.
 */
export async function sendPush(
  subscriptions: readonly StoredSubscription[],
  message: PushMessage,
): Promise<{ sent: number; gone: string[] }> {
  const details = vapidDetails();
  if (!details || subscriptions.length === 0) return { sent: 0, gone: [] };

  const gone: string[] = [];
  const allowed: StoredSubscription[] = [];
  for (const subscription of subscriptions) {
    if (isAllowedPushEndpoint(subscription.endpoint)) {
      allowed.push(subscription);
    } else {
      // Drop any invalid or non-push endpoint without making a network request.
      gone.push(subscription.endpoint);
    }
  }
  if (allowed.length === 0) return { sent: 0, gone };

  const results = await Promise.allSettled(
    allowed.map((subscription) =>
      webpush.sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.p256dh, auth: subscription.auth },
        },
        JSON.stringify(message),
        {
          vapidDetails: details,
          TTL: TTL_SECONDS,
          urgency: "normal",
          timeout: PUSH_TIMEOUT_MS,
        },
      ),
    ),
  );
  const failures: unknown[] = [];
  results.forEach((result, index) => {
    if (result.status === "fulfilled") return;
    const error = result.reason;
    if (
      error instanceof WebPushError &&
      (error.statusCode === 404 || error.statusCode === 410)
    ) {
      gone.push(allowed[index].endpoint);
    } else {
      failures.push(error);
    }
  });
  const sent =
    allowed.length -
    (gone.length - (subscriptions.length - allowed.length)) -
    failures.length;
  if (sent === 0 && failures.length > 0) throw failures[0];
  for (const failure of failures) console.error("Push failed", failure);
  return { sent, gone };
}

/**
 * Sends a message to every browser an owner turned push on in, and
 * forgets the ones that are gone. Runs from background jobs, with the
 * secret key.
 *
 * @param ownerId - The owner.
 * @param message - The notification.
 * @returns How many went out and how many subscriptions were removed.
 * @throws Error when the database can't be read, or no push went out for
 *   a reason that may pass.
 */
export async function pushToOwner(
  ownerId: string,
  message: PushMessage,
): Promise<{ sent: number; removed: number }> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth")
    .eq("owner_id", ownerId);
  if (error) throw new Error(`Couldn't read subscriptions: ${error.message}`);

  const { sent, gone } = await sendPush(data, message);
  if (gone.length > 0) {
    await admin
      .from("push_subscriptions")
      .delete()
      .eq("owner_id", ownerId)
      .in("endpoint", gone);
  }
  return { sent, removed: gone.length };
}
