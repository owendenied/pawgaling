import type { Metadata } from "next";
import Link from "next/link";

import { Wordmark } from "@/components/brand/wordmark";
import { ScreenMood } from "@/components/design/screen-mood";
import { LostPage } from "@/components/lambing/lost-page";
import { SpeciesFace } from "@/components/onboarding/species-face";
import { buttonVariants } from "@/components/ui/button";
import { getLook } from "@/lib/design/get-look";
import { samplePetLook } from "@/lib/mock/sample-look";

export const metadata: Metadata = { title: "Page not found" };

/**
 * Any address Pawgaling doesn't have: the wordmark, one plain line and a
 * way home. "/" sends signed-in owners on to Home, so one link serves
 * visitors and owners alike.
 */
export default async function NotFound() {
  // An owner in the new look sees it here too, on its paper.
  if ((await getLook()) === "lambing")
    return (
      <ScreenMood mood="petWorld" className="flex min-h-dvh flex-col bg-paper">
        <div className="px-4 py-4 md:px-8 md:py-5">
          <Link
            href="/"
            aria-label="pawgaling, home"
            className="inline-block rounded-lg outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid"
          >
            <Wordmark className="text-[28px] md:text-[34px]" />
          </Link>
        </div>
        <main className="flex flex-1 flex-col">
          <LostPage fallback={samplePetLook()} homeHref="/" />
        </main>
      </ScreenMood>
    );

  return (
    <div className="flex min-h-dvh flex-col bg-snow px-4 py-4 md:px-8 md:py-5">
      <Link
        href="/"
        aria-label="pawgaling, home"
        className="self-start rounded-lg outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid"
      >
        <Wordmark className="text-[28px] md:text-[34px]" />
      </Link>
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center pb-24 text-center">
        {/* A pet looking up from the floor: the drawn face from onboarding. */}
        <span
          aria-hidden
          className="mb-6 flex size-32 items-center justify-center rounded-full bg-ube-tint"
        >
          <SpeciesFace species="dog" className="size-20 md:size-20" />
        </span>
        <h1 className="type-title">This page isn&apos;t here</h1>
        <p className="mt-3 type-body">
          The link may be old, or the address has a typo.
        </p>
        <Link
          href="/"
          className={buttonVariants({ size: "lg", className: "mt-8 w-full" })}
        >
          Go home
        </Link>
      </main>
    </div>
  );
}
