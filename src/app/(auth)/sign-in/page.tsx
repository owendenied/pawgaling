import type { Metadata } from "next";

import { AuthForm } from "@/components/auth/auth-form";
import { AuthScreen } from "@/components/auth/auth-screen";
import { safeNext } from "@/lib/auth/access";

export const metadata: Metadata = { title: "Sign in" };

const NOTICES: Record<string, string> = {
  link: "That link didn't finish signing you in. If you just confirmed your email, sign in below.",
  google: "Google sign-in didn't start. Try again, or use your email.",
};

export default async function SignInPage({
  searchParams,
}: PageProps<"/sign-in">) {
  const params = await searchParams;
  const next = safeNext(
    typeof params.next === "string" ? params.next : null,
    "/home",
  );
  const error = typeof params.error === "string" ? params.error : null;

  return (
    <AuthScreen
      title="Sign in"
      description="Welcome back. Your pets are waiting."
      next={next}
      notice={error ? NOTICES[error] : undefined}
      switchTo={{
        prompt: "New to Pawgaling?",
        label: "Create an account",
        href: "/sign-up",
      }}
    >
      <AuthForm mode="sign-in" next={next} />
    </AuthScreen>
  );
}
