import type { Metadata } from "next";

import { AuthScreen } from "@/components/auth/auth-screen";
import { ForgotPasswordForm } from "@/components/auth/password-forms";

export const metadata: Metadata = { title: "Forgot password" };

const NOTICES: Record<string, string> = {
  link: "That reset link has expired or was opened in another browser. Ask for a new one below.",
};

/** Asks for a link to choose a new password. */
export default async function ForgotPasswordPage({
  searchParams,
}: PageProps<"/forgot-password">) {
  const { error } = await searchParams;

  return (
    <AuthScreen
      title="Forgot your password?"
      minimal
      notice={typeof error === "string" ? NOTICES[error] : undefined}
      switchTo={{
        prompt: "Remembered it?",
        label: "Sign in",
        href: "/sign-in",
      }}
    >
      <p className="type-body">
        Enter your account&apos;s email and we&apos;ll send you a link to choose
        a new one.
      </p>
      <ForgotPasswordForm />
    </AuthScreen>
  );
}
