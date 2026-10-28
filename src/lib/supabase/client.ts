import { createBrowserClient } from "@supabase/ssr";

import type { Database } from "./database.types";
import { requireSupabasePublicEnv } from "./env";

/**
 * The Supabase client for client components. It uses the publishable key,
 * so every query runs as the signed-in owner under row-level security.
 * In the browser, `createBrowserClient` returns one shared instance.
 *
 * @returns A typed Supabase client.
 */
export function createClient() {
  const { url, publishableKey } = requireSupabasePublicEnv();
  return createBrowserClient<Database>(url, publishableKey);
}
