export interface SupabasePublicEnv {
  url: string;
  publishableKey: string;
}

/**
 * Reads the Supabase settings that are safe to send to the browser. The
 * variables are written out in full so Next.js can inline them into
 * client bundles.
 *
 * @returns The URL and publishable key, or null when either is missing.
 */
export function supabasePublicEnv(): SupabasePublicEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey) return null;
  return { url, publishableKey };
}

/**
 * True when Supabase is set up. Without it (as in CI) the app runs on the
 * sample data only, so every screen still works for UI work and tests.
 */
export function isSupabaseConfigured(): boolean {
  return supabasePublicEnv() !== null;
}

/**
 * Like `supabasePublicEnv`, for code that can't run without Supabase.
 *
 * @throws Error when the variables are missing.
 */
export function requireSupabasePublicEnv(): SupabasePublicEnv {
  const env = supabasePublicEnv();
  if (!env) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be set",
    );
  }
  return env;
}
