import type { Metadata } from "next";
import Link from "next/link";

import { AuthForm } from "@/components/auth/auth-form";
import { AuthScreen } from "@/components/auth/auth-screen";

export const metadata: Metadata = { title: "Create your account" };

export default function SignUpPage() {
  return (
    <AuthScreen
      title="Create your account"
      description="Then add your pet and meet their avatar."
      next="/onboarding"
      switchTo={{
        prompt: "Already have an account?",
        label: "Sign in",
        href: "/sign-in",
      }}
    >
      <AuthForm mode="sign-up" />
      <p className="text-sm text-muted-foreground">
        We only use your email to sign you in and send your pet&apos;s
        reminders. See the{" "}
        <Link
          href="/privacy"
          className="font-extrabold text-ube underline underline-offset-4"
        >
          privacy notice
        </Link>
        .
      </p>
    </AuthScreen>
  );
}
