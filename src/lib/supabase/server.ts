import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import type { Database } from "./database.types";
import { requireSupabasePublicEnv } from "./env";

/**
 * The Supabase client for Server Components, Server Actions and route
 * handlers, acting as the signed-in owner (publishable key, row-level
 * security on). Create a new one for every request; never share one.
 *
 * @returns A typed Supabase client that reads and writes the auth cookies.
 */
export async function createClient() {
  const { url, publishableKey } = requireSupabasePublicEnv();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components can't set cookies. That's fine: the proxy
          // refreshes the session on every request before rendering.
        }
      },
    },
  });
}
