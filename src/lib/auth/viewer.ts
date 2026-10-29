import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

import { DEMO_COOKIE, resolveViewer, type Viewer } from "./access";

/**
 * Who is using the app in this request: a signed-in owner, the demo, or
 * nobody. Cached per request, so layouts and pages can all ask.
 *
 * @returns The viewer, or null when the visitor must sign in.
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const configured = isSupabaseConfigured();
  const demoCookie = (await cookies()).get(DEMO_COOKIE)?.value === "1";
  if (!configured)
    return resolveViewer({ configured, claims: null, demoCookie });

  const supabase = await createClient();
  // getClaims verifies the token, unlike getSession, which trusts it.
  const { data } = await supabase.auth.getClaims();
  return resolveViewer({
    configured,
    claims: data?.claims ?? null,
    demoCookie,
  });
});

/**
 * Like `getViewer`, for screens that need one. The proxy normally sends
 * signed-out visitors to sign in first; this is the server-side backstop.
 *
 * @returns The viewer.
 */
export async function requireViewer(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect("/sign-in");
  return viewer;
}

/**
 * For Server Actions that save data: the signed-in owner's id.
 *
 * @returns The owner's user id.
 * @throws Error in demo mode or when signed out; the UI never offers saving then.
 */
export async function requireOwnerId(): Promise<string> {
  const viewer = await getViewer();
  if (viewer?.kind !== "owner") throw new Error("Sign in to save changes");
  return viewer.userId;
}
