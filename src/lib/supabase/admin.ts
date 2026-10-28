import "server-only";

import { createClient } from "@supabase/supabase-js";

import type { Database } from "./database.types";
import { requireSupabasePublicEnv } from "./env";

/**
 * A Supabase client with the secret key. It bypasses row-level security,
 * so use it only for tables the server owns (AI usage and cache), never
 * to read or write an owner's data; that goes through `createClient` in
 * server.ts, as the owner.
 *
 * @returns A client that keeps no session.
 * @throws Error when SUPABASE_SECRET_KEY or the public variables are missing.
 */
export function createAdminClient() {
  const { url } = requireSupabasePublicEnv();
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey) throw new Error("SUPABASE_SECRET_KEY is missing");
  return createClient<Database>(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
