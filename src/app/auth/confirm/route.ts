import type { EmailOtpType } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { DEMO_COOKIE, safeNext } from "@/lib/auth/access";
import { createClient } from "@/lib/supabase/server";

// The link types Supabase's email templates can send here.
const otpType = z.enum([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]) satisfies z.ZodType<EmailOtpType>;

/**
 * Where email links land when the Supabase email template points them
 * here with a `token_hash` (see docs/architecture.md, "Accounts and demo
 * mode"). Unlike /auth/callback's code, the hash works in any browser, so
 * a reset link opened on another phone still works. Supabase checks it
 * and signs the owner in, then they continue to `next`: for a reset link,
 * /reset-password.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = otpType.safeParse(searchParams.get("type"));
  const recovery = type.success && type.data === "recovery";
  const next = safeNext(
    searchParams.get("next"),
    recovery ? "/reset-password" : "/home",
  );

  if (tokenHash && type.success) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({
      type: type.data,
      token_hash: tokenHash,
    });
    if (!error) {
      (await cookies()).delete(DEMO_COOKIE);
      return NextResponse.redirect(new URL(next, origin));
    }
  }
  // Expired or already used.
  return NextResponse.redirect(
    new URL(
      recovery ? "/forgot-password?error=link" : "/sign-in?error=link",
      origin,
    ),
  );
}
