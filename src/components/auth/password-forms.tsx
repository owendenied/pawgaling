"use client";

import { CircleAlert, MailCheck } from "lucide-react";
import { useActionState, useId } from "react";

import { Button } from "@/components/ui/button";
import { FIELD, FIELD_HINT, FIELD_LABEL } from "@/components/ui/field";
import {
  requestPasswordReset,
  updatePassword,
  type AuthFormState,
} from "@/lib/auth/actions";

const INITIAL: AuthFormState = { error: null };

// Errors in ink with an icon, never red (red is kept for emergencies).
function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="flex gap-2 font-semibold text-ink">
      <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
      {message}
    </p>
  );
}

/**
 * Asks for a password reset link. Afterwards it says the same thing
 * whether or not the email has an account.
 */
export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(
    requestPasswordReset,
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
          <span className="font-extrabold text-ink">Check your email.</span> If
          there&apos;s an account for {state.checkEmailAt}, we sent it a link to
          choose a new password. It works once, for an hour. If nothing comes
          within a few minutes, check your spam folder.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-5">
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
      <FormError message={state.error} />
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? "Sending…" : "Send me a link"}
      </Button>
    </form>
  );
}

/** Chooses a new password, typed twice, for the signed-in owner. */
export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, INITIAL);
  const id = useId();

  return (
    <form action={action} className="flex flex-col gap-5">
      <div>
        <label htmlFor={`${id}-password`} className={FIELD_LABEL}>
          New password
        </label>
        <input
          id={`${id}-password`}
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          required
          aria-describedby={`${id}-hint`}
          className={FIELD}
        />
        <span id={`${id}-hint`} className={FIELD_HINT}>
          At least 8 characters.
        </span>
      </div>
      <div>
        <label htmlFor={`${id}-confirm`} className={FIELD_LABEL}>
          Type it again
        </label>
        <input
          id={`${id}-confirm`}
          name="confirm"
          type="password"
          autoComplete="new-password"
          maxLength={72}
          required
          className={FIELD}
        />
      </div>
      <FormError message={state.error} />
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? "Saving…" : "Save new password"}
      </Button>
    </form>
  );
}
