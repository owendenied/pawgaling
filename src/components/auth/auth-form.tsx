"use client";

import { CircleAlert, MailCheck } from "lucide-react";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import {
  signInWithEmail,
  signUpWithEmail,
  type AuthFormState,
} from "@/lib/auth/actions";

const FIELD =
  "h-12 rounded-xl border-2 border-input bg-card px-4 font-normal outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube";

const INITIAL: AuthFormState = { error: null };

/**
 * Email and password, for signing in or creating an account. Errors come
 * back from the Server Action in plain language, in ink with an icon
 * (never red, which is kept for emergencies).
 */
export function AuthForm({
  mode,
  next,
}: {
  mode: "sign-in" | "sign-up";
  /** Where to go after signing in. */
  next?: string;
}) {
  const [state, action, pending] = useActionState(
    mode === "sign-in" ? signInWithEmail : signUpWithEmail,
    INITIAL,
  );

  if (state.checkEmailAt) {
    return (
      <div role="status" className="flex gap-3 rounded-2xl bg-secondary p-4">
        <MailCheck aria-hidden className="mt-1 size-6 shrink-0" />
        <p>
          <span className="font-extrabold">Check your email.</span> We sent a
          link to {state.checkEmailAt}. Open it on this phone or computer to
          finish creating your account.
        </p>
      </div>
    );
  }

  const signUp = mode === "sign-up";
  return (
    <form action={action} className="flex flex-col gap-5">
      {next && <input type="hidden" name="next" value={next} />}
      <label className="flex flex-col gap-2 font-extrabold">
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          className={FIELD}
        />
      </label>
      <label className="flex flex-col gap-2 font-extrabold">
        Password
        <input
          name="password"
          type="password"
          autoComplete={signUp ? "new-password" : "current-password"}
          minLength={signUp ? 8 : undefined}
          maxLength={72}
          required
          aria-describedby={signUp ? "password-hint" : undefined}
          className={FIELD}
        />
        {signUp && (
          <span
            id="password-hint"
            className="font-normal text-muted-foreground"
          >
            At least 8 characters.
          </span>
        )}
      </label>
      {state.error && (
        <p role="alert" className="flex gap-2">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending}>
        {signUp
          ? pending
            ? "Creating your account…"
            : "Create account"
          : pending
            ? "Signing in…"
            : "Sign in"}
      </Button>
    </form>
  );
}
