import { loadEnv } from "vite";

// Reads .env.local the way `next dev` does, so tests know whether this
// copy of the app has accounts (Supabase) or runs on sample data only.
const env = loadEnv("development", process.cwd(), "");

/** True when Supabase is set up and the app asks visitors to sign in. */
export const accountsConfigured = Boolean(
  env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);
