"use server";

import type { AuthError } from "@supabase/supabase-js";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

import { DEMO_COOKIE, safeNext } from "./access";

export interface AuthFormState {
  error: string | null;
  /** Set after sign-up when Supabase sends a confirmation email first. */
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
  const origin = (await headers()).get("origin");
  return origin ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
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

/** Signs the owner out on this device and returns to the landing page. */
export async function signOut(): Promise<void> {
  const supabase = await createClient();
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
