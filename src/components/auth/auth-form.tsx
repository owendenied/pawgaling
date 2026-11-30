"use client";

import { CircleAlert, MailCheck } from "lucide-react";
import Link from "next/link";
import { useActionState, useId } from "react";

import { Button } from "@/components/ui/button";
import { FIELD, FIELD_HINT, FIELD_LABEL } from "@/components/ui/field";
import {
  signInWithEmail,
  signUpWithEmail,
  type AuthFormState,
} from "@/lib/auth/actions";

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
  const id = useId();

  if (state.checkEmailAt) {
    return (
      <div
        role="status"
        className="flex gap-3 rounded-card border-2 border-line px-4 py-4"
      >
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-calamansi-tint text-calamansi-ink"
        >
          <MailCheck className="size-[22px]" />
        </span>
        <p className="type-body">
          <span className="font-extrabold text-ink">Check your email.</span> We
          sent a link to {state.checkEmailAt}. Open it on this phone or computer
          to finish creating your account.
        </p>
      </div>
    );
  }

  const signUp = mode === "sign-up";
  return (
    <form action={action} className="flex flex-col gap-5">
      {next && <input type="hidden" name="next" value={next} />}
      <div>
        <label htmlFor={`${id}-email`} className={FIELD_LABEL}>
          Email
        </label>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          autoComplete="email"
          required
          className={FIELD}
        />
      </div>
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={`${id}-password`} className={FIELD_LABEL}>
            Password
          </label>
          {!signUp && (
            <Link
              href="/forgot-password"
              className="rounded-md text-[15px] font-bold text-ube underline-offset-4 outline-hidden hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
            >
              Forgot password?
            </Link>
          )}
        </div>
        <input
          id={`${id}-password`}
          name="password"
          type="password"
          autoComplete={signUp ? "new-password" : "current-password"}
          minLength={signUp ? 8 : undefined}
          maxLength={72}
          required
          aria-describedby={signUp ? `${id}-hint` : undefined}
          className={FIELD}
        />
        {signUp && (
          <span id={`${id}-hint`} className={FIELD_HINT}>
            At least 8 characters.
          </span>
        )}
      </div>
      {state.error && (
        <p role="alert" className="flex gap-2 font-semibold text-ink">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending} className="w-full">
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
