import type { Metadata } from "next";
import Link from "next/link";

import { AuthForm } from "@/components/auth/auth-form";
import { AuthScreen } from "@/components/auth/auth-screen";

export const metadata: Metadata = { title: "Create your account" };

export default function SignUpPage() {
  return (
    <AuthScreen
      title="Create your account"
      next="/onboarding"
      switchTo={{
        prompt: "Already have an account?",
        label: "Sign in",
        href: "/sign-in",
      }}
    >
      <AuthForm mode="sign-up" />
      <p className="text-center type-caption text-muted">
        We only use your email to sign you in and send your pet&apos;s
        reminders. See the{" "}
        <Link
          href="/privacy"
          className="rounded-md font-extrabold text-ube underline underline-offset-4 outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
        >
          privacy notice
        </Link>
        .
      </p>
    </AuthScreen>
  );
}
