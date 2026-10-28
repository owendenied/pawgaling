import Link from "next/link";
import type { ReactNode } from "react";

import { ScreenMood } from "@/components/design/screen-mood";
import { buttonVariants } from "@/components/ui/button";
import { startDemo } from "@/lib/auth/actions";
import { isSupabaseConfigured } from "@/lib/supabase/env";

import { GoogleButton } from "./google-button";

/**
 * The sign-in and sign-up screens: Google first, then email, then a way
 * to switch screens or just try the demo. When this copy of the app has
 * no Supabase, it says so and offers the demo instead.
 */
export function AuthScreen({
  title,
  description,
  next,
  notice,
  switchTo,
  children,
}: {
  title: string;
  description: string;
  next?: string;
  /** A message from an earlier step, e.g. a link that didn't work. */
  notice?: string;
  switchTo: { prompt: string; label: string; href: string };
  /** The email form. */
  children: ReactNode;
}) {
  const configured = isSupabaseConfigured();

  return (
    <ScreenMood mood="results">
      <div className="mx-auto w-full max-w-md px-4 py-8 md:py-12">
        <h1 className="text-3xl font-extrabold">{title}</h1>
        <p className="mt-1 text-lg text-muted-foreground">{description}</p>

        {notice && (
          <p role="status" className="mt-6 rounded-2xl bg-secondary p-4">
            {notice}
          </p>
        )}

        {configured ? (
          <div className="mt-6 flex flex-col gap-6">
            <GoogleButton next={next} />
            <p className="flex items-center gap-3 text-muted-foreground before:h-0.5 before:flex-1 before:bg-border after:h-0.5 after:flex-1 after:bg-border">
              or use your email
            </p>
            {children}
            <p>
              {switchTo.prompt}{" "}
              <Link
                href={switchTo.href}
                className="font-extrabold text-ube underline underline-offset-4"
              >
                {switchTo.label}
              </Link>
            </p>
          </div>
        ) : (
          <p className="mt-6">
            Accounts aren&apos;t set up in this copy of Pawgaling yet. You can
            still try it with the sample pets.
          </p>
        )}

        <form action={startDemo} className="mt-8 border-t-2 border-border pt-6">
          <p className="mb-3 text-muted-foreground">
            Just looking? Nothing is saved in the demo.
          </p>
          <button
            type="submit"
            className={buttonVariants({ variant: "secondary" })}
          >
            Try with a sample pet
          </button>
        </form>
      </div>
    </ScreenMood>
  );
}
