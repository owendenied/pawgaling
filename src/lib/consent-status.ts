import "server-only";

import { createClient } from "@/lib/supabase/server";

import { CONSENT_VERSION } from "./consent";

/**
 * Whether the signed-in owner agreed to the current version of the
 * consent screen. Row-level security limits the read to the owner's own
 * consents. A failed read counts as no: nothing is uploaded without it.
 *
 * @returns True when a consent row with `CONSENT_VERSION` exists.
 */
export async function hasCurrentConsent(): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("consents")
    .select("id")
    .eq("version", CONSENT_VERSION)
    .limit(1);
  return !error && (data?.length ?? 0) > 0;
}
