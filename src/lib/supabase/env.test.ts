import { afterEach, describe, expect, it, vi } from "vitest";

import {
  isSupabaseConfigured,
  requireSupabasePublicEnv,
  supabasePublicEnv,
} from "./env";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("supabasePublicEnv", () => {
  it("returns the URL and publishable key when both are set", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_x");
    expect(supabasePublicEnv()).toEqual({
      url: "https://example.supabase.co",
      publishableKey: "sb_publishable_x",
    });
    expect(isSupabaseConfigured()).toBe(true);
  });

  it("treats a missing or empty variable as not configured", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    expect(supabasePublicEnv()).toBeNull();
    expect(isSupabaseConfigured()).toBe(false);
    expect(() => requireSupabasePublicEnv()).toThrow(/must be set/);
  });
});
