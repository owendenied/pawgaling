import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

import { DEMO_COOKIE, safeNext } from "@/lib/auth/access";
import { trustedSiteOrigin } from "@/lib/auth/origin";
import { createClient } from "@/lib/supabase/server";

function authRedirect(url: URL): NextResponse {
  const response = NextResponse.redirect(url);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

/**
 * Where Google sign-in, email confirmation and password reset links land
 * with Supabase's default emails. Supabase adds a one-time `code`, which
 * is swapped for a session here (PKCE), then the owner continues to
 * `next`. The code only works in the browser that started the sign-in;
 * /auth/confirm takes links that work in any browser.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const baseOrigin = await trustedSiteOrigin(origin);
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"), "/home");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      (await cookies()).delete(DEMO_COOKIE);
      return authRedirect(new URL(next, baseOrigin));
    }
  }
  // A reset link opened in another browser can't be finished here (the
  // code belongs to the browser that asked), so the owner asks again.
  if (next.startsWith("/reset-password")) {
    return authRedirect(new URL("/forgot-password?error=link", baseOrigin));
  }
  // e.g. a confirmation link opened in another browser: the email is
  // confirmed, but the session has to start with a normal sign-in.
  return authRedirect(new URL("/sign-in?error=link", baseOrigin));
}
