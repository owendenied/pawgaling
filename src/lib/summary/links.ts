import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { vetSummarySchema, type VetSummary } from "@/lib/types/summary";

/*
 * Share links for vet summaries. A link carries a random token; only its
 * SHA-256 is stored. The server makes and opens links with the secret key,
 * because the vet has no account and owners may not write links
 * themselves (see docs/database.md#summary_links).
 */

/** How long a link can work, in days; 7 unless the owner picks otherwise. */
export const SHARE_DAYS = [1, 7, 30] as const;
export type ShareDays = (typeof SHARE_DAYS)[number];
export const DEFAULT_SHARE_DAYS: ShareDays = 7;

const DAY_MS = 24 * 60 * 60 * 1000;
// 32 random bytes, base64url without padding.
const TOKEN = /^[A-Za-z0-9_-]{43}$/;

/**
 * SHA-256 of a link's token, as hex: what the database stores.
 *
 * @param token - The token from the link.
 * @returns 64 hex characters.
 */
export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token),
  );
  return Buffer.from(digest).toString("hex");
}

/**
 * A new random token, long enough that links can't be guessed.
 *
 * @returns The token, for the link.
 */
export function newToken(): string {
  return Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString(
    "base64url",
  );
}

/**
 * Whether a link still opens.
 *
 * @param link - Its expiry and revocation times.
 * @param now - The current time.
 * @returns "open", "expired" or "revoked".
 */
export function linkState(
  link: { expiresAt: string; revokedAt: string | null },
  now: Date,
): "open" | "expired" | "revoked" {
  if (link.revokedAt !== null) return "revoked";
  return Date.parse(link.expiresAt) > now.getTime() ? "open" : "expired";
}

/**
 * Saves a link to a frozen copy of the summary. Call it only with a
 * summary built from the signed-in owner's own rows.
 *
 * @param input - The owner, the pet, the summary and how long it works.
 * @returns The token for the link, and when it stops working.
 * @throws Error when the link couldn't be saved.
 */
export async function createSummaryLink(input: {
  ownerId: string;
  petId: string;
  summary: VetSummary;
  days: ShareDays;
  now?: Date;
}): Promise<{ token: string; expiresAt: string }> {
  const now = input.now ?? new Date();
  const token = newToken();
  const expiresAt = new Date(now.getTime() + input.days * DAY_MS).toISOString();
  const { error } = await createAdminClient()
    .from("summary_links")
    .insert({
      owner_id: input.ownerId,
      pet_id: input.petId,
      token_hash: await hashToken(token),
      content: input.summary,
      created_at: now.toISOString(),
      expires_at: expiresAt,
    });
  if (error) throw new Error(`Couldn't save the link: ${error.message}`);
  return { token, expiresAt };
}

/**
 * The summary behind a link, if the link still opens.
 *
 * @param token - The token from the link.
 * @param now - The current time.
 * @returns The frozen summary and when the link stops working, or null
 *   for a link that's unknown, expired or turned off. Callers show the
 *   same message for all three, so a link's history isn't given away.
 * @throws Error when the database can't be read.
 */
export async function openSummaryLink(
  token: string,
  now: Date = new Date(),
): Promise<{ summary: VetSummary; expiresAt: string } | null> {
  if (!TOKEN.test(token)) return null;
  const { data, error } = await createAdminClient()
    .from("summary_links")
    .select("content, expires_at, revoked_at")
    .eq("token_hash", await hashToken(token))
    .is("revoked_at", null)
    .gt("expires_at", now.toISOString())
    .maybeSingle();
  if (error) throw new Error(`Couldn't read the link: ${error.message}`);
  if (
    !data ||
    linkState(
      { expiresAt: data.expires_at, revokedAt: data.revoked_at },
      now,
    ) !== "open"
  ) {
    return null;
  }
  return {
    summary: vetSummarySchema.parse(data.content),
    expiresAt: data.expires_at,
  };
}
