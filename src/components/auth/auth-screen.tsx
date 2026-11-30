import Link from "next/link";
import type { ReactNode } from "react";

import { ScreenMood } from "@/components/design/screen-mood";
import { DemoButton } from "@/components/landing/demo-button";
import { buttonVariants } from "@/components/ui/button";
import { startDemo } from "@/lib/auth/actions";
import { createMockData, MOCK_IDS } from "@/lib/mock";
import { isSupabaseConfigured } from "@/lib/supabase/env";

import { GoogleButton } from "./google-button";
import { WavingPet } from "./waving-pet";

const TEXT_LINK =
  "rounded-md font-extrabold text-ube underline underline-offset-4 outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid";

/**
 * The sign-in and sign-up screens, in the flow mood with no card around
 * the form: the sample pet waving, one heading, Google, then email, then
 * a way to switch screens or just try the demo. When this copy of the app
 * has no Supabase, it says so and the demo becomes the main action.
 * `minimal` (the password screens) keeps only the heading, the form and
 * the way back: no Google and no demo.
 */
export function AuthScreen({
  title,
  next,
  notice,
  switchTo,
  minimal = false,
  children,
}: {
  title: string;
  next?: string;
  /** A message from an earlier step, e.g. a link that didn't work. */
  notice?: string;
  switchTo?: { prompt: string; label: string; href: string };
  minimal?: boolean;
  /** The email form. */
  children: ReactNode;
}) {
  const configured = isSupabaseConfigured();
  const pet = createMockData().pets.find(
    (item) => item.id === MOCK_IDS.pets.bantay,
  );

  return (
    <ScreenMood mood="flow" className="flex flex-col lg:flex-none">
      <div className="mx-auto flex w-full max-w-[400px] flex-col px-4 pt-2 pb-14 md:pt-6">
        {pet && (
          <WavingPet
            pet={{ species: pet.species, ...pet.traits }}
            name={pet.name}
            // The desktop panel beside the form already shows the pets.
            className="mx-auto lg:hidden"
          />
        )}
        <h1 className="mt-4 text-center type-title lg:mt-0 lg:text-left">
          {title}
        </h1>

        {notice && (
          <p
            role="status"
            className="mt-6 rounded-2xl bg-sky-tint px-4 py-3 text-[15px] font-semibold text-sky-ink"
          >
            {notice}
          </p>
        )}

        {configured ? (
          <div className="mt-7 flex flex-col gap-5">
            {!minimal && (
              <>
                <GoogleButton next={next} />
                <p className="flex items-center gap-3 type-caption text-muted before:h-0.5 before:flex-1 before:bg-line after:h-0.5 after:flex-1 after:bg-line">
                  or
                </p>
              </>
            )}
            {children}
            {switchTo && (
              <p className="text-center text-[15px] font-semibold text-ink-soft">
                {switchTo.prompt}{" "}
                <Link href={switchTo.href} className={TEXT_LINK}>
                  {switchTo.label}
                </Link>
              </p>
            )}
          </div>
        ) : (
          <p className="mt-6 text-center type-body lg:text-left">
            Accounts aren&apos;t set up in this copy of Pawgaling yet. You can
            still try it with the sample pets.
          </p>
        )}

        {/* A form, so it works before JavaScript loads and a prefetch can
            never start the demo. */}
        {/* Without accounts, the demo is the only way in, even here. */}
        {(!minimal || !configured) && (
          <form
            action={startDemo}
            className={
              configured
                ? "mt-8 text-center text-[15px] font-semibold text-ink-soft"
                : "mt-6"
            }
          >
            {configured ? (
              <>
                Just looking?{" "}
                <DemoButton className={TEXT_LINK}>
                  Try with a sample pet
                </DemoButton>
              </>
            ) : (
              <DemoButton
                className={buttonVariants({ size: "lg", className: "w-full" })}
              >
                Try with a sample pet
              </DemoButton>
            )}
          </form>
        )}
      </div>
    </ScreenMood>
  );
}
