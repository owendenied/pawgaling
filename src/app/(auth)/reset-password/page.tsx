import type { Metadata } from "next";
import Link from "next/link";

import { AuthScreen } from "@/components/auth/auth-screen";
import { ResetPasswordForm } from "@/components/auth/password-forms";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Choose a new password" };

/**
 * Chooses a new password. A reset link signs the owner in on its way
 * here; without a session (an old tab, a typed address) it offers a new
 * link instead of a form that can't work.
 */
export default async function ResetPasswordPage() {
  const signedIn =
    isSupabaseConfigured() &&
    Boolean((await (await createClient()).auth.getClaims()).data?.claims.sub);

  if (!signedIn) {
    return (
      <AuthScreen title="This link has expired" minimal>
        <p className="type-body">
          Reset links work once, for an hour, in the browser that asked for
          them. Ask for a new one and open it here.
        </p>
        <Link
          href="/forgot-password"
          className={buttonVariants({ size: "lg", className: "w-full" })}
        >
          Send me a new link
        </Link>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title="Choose a new password" minimal>
      <ResetPasswordForm />
    </AuthScreen>
  );
}
