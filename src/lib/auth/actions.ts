"use server";

import type { AuthError } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { ownerMediaPaths, removeMedia } from "@/lib/media/delete";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

import { DEMO_COOKIE, safeNext } from "./access";
import { trustedSiteOrigin } from "./origin";
import { isLeakedPassword } from "./pwned-password";

const LEAKED_PASSWORD_ERROR =
  "That password has appeared in a public data breach. Choose a different password.";

export interface AuthFormState {
  error: string | null;
  /**
   * Set after sign-up when Supabase sends a confirmation email first, and
   * after a password reset is asked for.
   */
  checkEmailAt?: string;
}

const signUpSchema = z.object({
  email: z.email("Enter an email address like name@example.com."),
  // bcrypt, which Supabase uses, reads at most 72 bytes.
  password: z
    .string()
    .min(8, "Use at least 8 characters for your password.")
    .max(72, "Use at most 72 characters for your password."),
});

const signInSchema = z.object({
  email: z.email("Enter an email address like name@example.com."),
  password: z.string().min(1, "Enter your password."),
});

const resetRequestSchema = z.object({
  email: z.email("Enter an email address like name@example.com."),
});

const newPasswordSchema = z
  .object({
    password: signUpSchema.shape.password,
    confirm: z.string(),
  })
  .refine((value) => value.password === value.confirm, {
    message: "The two passwords don't match. Type the same one twice.",
  });

// Plain-language messages for the errors owners can fix themselves.
const AUTH_ERRORS: Record<string, string> = {
  invalid_credentials: "That email and password don't match.",
  user_already_exists:
    "There's already an account with that email. Sign in instead.",
  email_exists: "There's already an account with that email. Sign in instead.",
  weak_password: "Choose a stronger password: at least 8 characters.",
  email_not_confirmed:
    "Confirm your email first: open the link we sent to your inbox.",
  over_request_rate_limit: "Too many tries. Wait a minute, then try again.",
  over_email_send_rate_limit:
    "We can't send another email right now. Wait a while, then try again.",
  signup_disabled: "New accounts are paused right now. Try the demo instead.",
  same_password: "Choose a password different from your old one.",
  session_not_found:
    "Your reset link has expired. Ask for a new one from the sign-in screen.",
};

function authMessage(error: AuthError): string {
  return (
    (error.code && AUTH_ERRORS[error.code]) ??
    "Something went wrong. Try again in a moment."
  );
}

function credentials(formData: FormData) {
  return {
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  };
}

// Where auth emails and Google should send the owner back to: this
// deployment. Supabase only accepts URLs on its allow list.
async function siteOrigin(): Promise<string> {
  return trustedSiteOrigin();
}

async function leaveDemoMode() {
  (await cookies()).delete(DEMO_COOKIE);
}

/**
 * Creates an account with email and password. When email confirmation is
 * on, Supabase sends a link first; otherwise the owner is signed in and
 * goes straight to onboarding.
 *
 * @param _state - The previous form state (unused).
 * @param formData - `email` and `password`.
 * @returns An error to show, or where the confirmation email went.
 */
export async function signUpWithEmail(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = signUpSchema.safeParse(credentials(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (await isLeakedPassword(parsed.data.password)) {
    return { error: LEAKED_PASSWORD_ERROR };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    ...parsed.data,
    options: {
      emailRedirectTo: `${await siteOrigin()}/auth/callback?next=/onboarding`,
    },
  });
  if (error) return { error: authMessage(error) };
  if (!data.session) return { error: null, checkEmailAt: parsed.data.email };

  await leaveDemoMode();
  redirect("/onboarding");
}

/**
 * Signs in with email and password, then continues to `next`.
 *
 * @param _state - The previous form state (unused).
 * @param formData - `email`, `password` and an optional `next` path.
 * @returns An error to show; on success it redirects instead.
 */
export async function signInWithEmail(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = signInSchema.safeParse(credentials(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: authMessage(error) };

  await leaveDemoMode();
  redirect(safeNext(formData.get("next")?.toString(), "/home"));
}

/**
 * Starts Google sign-in. Supabase sends the owner to Google and back to
 * /auth/callback, which finishes signing in.
 *
 * @param formData - An optional `next` path to continue to afterwards.
 */
export async function signInWithGoogle(formData: FormData): Promise<void> {
  const next = safeNext(formData.get("next")?.toString(), "/home");
  const callback = new URL("/auth/callback", await siteOrigin());
  callback.searchParams.set("next", next);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callback.toString() },
  });
  if (error || !data.url) redirect("/sign-in?error=google");
  redirect(data.url);
}

/**
 * Sends a password reset link. The link lands on /auth/confirm (or
 * /auth/callback with Supabase's default email), which signs the owner in
 * and opens /reset-password to choose a new one.
 *
 * It answers the same whether or not the email has an account, so the
 * form can't be used to find out who uses Pawgaling. Only a rate limit is
 * reported, since the owner can act on it.
 *
 * @param _state - The previous form state (unused).
 * @param formData - `email`.
 * @returns An error to show, or where the link went.
 */
export async function requestPasswordReset(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = resetRequestSchema.safeParse({
    email: String(formData.get("email") ?? "").trim(),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(
    parsed.data.email,
    {
      redirectTo: `${await siteOrigin()}/auth/callback?next=/reset-password`,
    },
  );
  if (error?.code?.startsWith("over_")) return { error: authMessage(error) };
  if (error) console.error("Password reset email failed:", error);
  return { error: null, checkEmailAt: parsed.data.email };
}

/**
 * Sets a new password for the signed-in owner: after a reset link, which
 * signs them in for this, or from their account.
 *
 * @param _state - The previous form state (unused).
 * @param formData - `password` and `confirm`, which must match.
 * @returns An error to show; on success it redirects to Home.
 */
export async function updatePassword(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = newPasswordSchema.safeParse({
    password: String(formData.get("password") ?? ""),
    confirm: String(formData.get("confirm") ?? ""),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (await isLeakedPassword(parsed.data.password)) {
    return { error: LEAKED_PASSWORD_ERROR };
  }

  const supabase = await createClient();
  // Verify the live session against Supabase Auth (not local JWT claims only).
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: AUTH_ERRORS.session_not_found };

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });
  if (error) return { error: authMessage(error) };

  // Invalidate any other active sessions after a password change/reset.
  await supabase.auth.signOut({ scope: "others" });
  await leaveDemoMode();
  redirect("/home");
}

/** Signs the owner out on this device and returns to the landing page. */
export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}

/**
 * Deletes the signed-in owner's account and everything in it, as the
 * privacy page promises (RA 10173). Files go first, as the owner: storage
 * keeps files when their rows go, so they're listed by folder. Only once
 * every file is gone is the auth user deleted, which cascades to every
 * table that holds the owner's data. Deleting an auth user needs the secret
 * key; it's the one owner action that uses the admin client.
 *
 * @returns An error to show when something couldn't be deleted (the
 *   account then stays, so the owner can try again); otherwise it signs
 *   out and redirects to the landing page.
 */
export async function deleteAccount(): Promise<{ error: string } | void> {
  const supabase = await createClient();
  // Server-verified session check so a revoked or stale JWT can't delete the account.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const ownerId = user?.id;
  if (!ownerId) {
    return { error: "Sign in again to delete your account." };
  }

  try {
    const failed = await removeMedia(
      supabase,
      await ownerMediaPaths(supabase, ownerId),
    );
    if (failed > 0) throw new Error(`${failed} file(s) weren't deleted`);
  } catch (error) {
    console.error("Couldn't delete the account's files:", error);
    return {
      error:
        "We couldn't delete your photos and videos right now, so your account is still here. Check your connection and try again.",
    };
  }

  const { error } = await createAdminClient().auth.admin.deleteUser(ownerId);
  if (error) {
    console.error("Couldn't delete the auth user:", error);
    return {
      error:
        "We deleted your photos and videos but couldn't delete your account. Try again in a moment.",
    };
  }

  // The user is gone, so the server may refuse this; the local session
  // cookies are cleared either way.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}

/** "Try with a sample pet": opens Home with the sample pets, no account. */
export async function startDemo(): Promise<void> {
  (await cookies()).set(DEMO_COOKIE, "1", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  redirect("/home");
}

/** Leaves the demo and returns to the landing page. */
export async function leaveDemo(): Promise<void> {
  await leaveDemoMode();
  redirect("/");
}
