import { createServerClient } from "@supabase/ssr";
import type { JwtPayload } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import type { Database } from "./database.types";
import { supabasePublicEnv } from "./env";

export interface SessionUpdate {
  /** The response to send on, carrying any refreshed auth cookies. */
  response: NextResponse;
  /** The verified token claims, or null when nobody is signed in. */
  claims: JwtPayload | null;
}

/**
 * Refreshes the owner's Supabase session for one request, from the proxy.
 * Access tokens expire after an hour; this swaps an expired one for a new
 * one and writes the new cookies to both the request (so Server
 * Components see them) and the response (so the browser keeps them).
 *
 * @param request - The incoming request.
 * @returns The response to continue with, and who is signed in.
 */
export async function updateSession(
  request: NextRequest,
): Promise<SessionUpdate> {
  let response = NextResponse.next({ request });
  const env = supabasePublicEnv();
  if (!env) return { response, claims: null };

  const supabase = createServerClient<Database>(env.url, env.publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        // Keeps CDNs from caching a response that carries a session token.
        for (const [key, value] of Object.entries(headers)) {
          response.headers.set(key, value);
        }
      },
    },
  });

  // getClaims verifies the token's signature (and refreshes it when it
  // has expired). Nothing may run between creating the client and this
  // call, or a refreshed session can be lost.
  const { data } = await supabase.auth.getClaims();
  return { response, claims: data?.claims ?? null };
}
