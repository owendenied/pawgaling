import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

import { DEMO_COOKIE, safeNext } from "@/lib/auth/access";
import { createClient } from "@/lib/supabase/server";

/**
 * Where Google sign-in, email confirmation and password reset links land
 * with Supabase's default emails. Supabase adds a one-time `code`, which
 * is swapped for a session here (PKCE), then the owner continues to
 * `next`. The code only works in the browser that started the sign-in;
 * /auth/confirm takes links that work in any browser.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"), "/home");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      (await cookies()).delete(DEMO_COOKIE);
      return NextResponse.redirect(new URL(next, origin));
    }
  }
  // A reset link opened in another browser can't be finished here (the
  // code belongs to the browser that asked), so the owner asks again.
  if (next.startsWith("/reset-password")) {
    return NextResponse.redirect(
      new URL("/forgot-password?error=link", origin),
    );
  }
  // e.g. a confirmation link opened in another browser: the email is
  // confirmed, but the session has to start with a normal sign-in.
  return NextResponse.redirect(new URL("/sign-in?error=link", origin));
}
