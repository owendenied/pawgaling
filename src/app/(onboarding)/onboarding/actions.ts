"use server";

import { requireOwnerId } from "@/lib/auth/viewer";
import { CONSENT_VERSION } from "@/lib/consent";
import { createClient } from "@/lib/supabase/server";

/**
 * Records that the signed-in owner agreed to the current consent screen.
 * The version is set here, never by the browser, and the database stamps
 * the time.
 *
 * @returns Whether the consent was saved.
 */
export async function recordConsent(): Promise<boolean> {
  await requireOwnerId();
  const supabase = await createClient();
  const { error } = await supabase
    .from("consents")
    .insert({ version: CONSENT_VERSION });
  return error === null;
}
