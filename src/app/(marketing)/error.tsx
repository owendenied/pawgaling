"use client";

import Link from "next/link";

import { Wordmark } from "@/components/brand/wordmark";
import { ScreenMood } from "@/components/design/screen-mood";
import { Button } from "@/components/ui/button";

/**
 * Shown when the landing or privacy page can't load. It keeps the brand
 * and a way back, so a visitor's first look at Pawgaling is never a
 * blank browser error. "Try again" fetches the page again.
 */
export default function MarketingError({ retry }: { retry: () => void }) {
  return (
    <ScreenMood mood="results" className="min-h-dvh px-4 py-6 md:px-8">
      <Link
        href="/"
        aria-label="pawgaling, home"
        className="inline-block rounded-lg outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid"
      >
        <Wordmark className="text-[30px]" />
      </Link>
      {/* Calm and still: a bordered card, no pet, no motion. */}
      <main className="mx-auto mt-16 max-w-md rounded-card border-2 border-line bg-snow px-6 py-8 text-center">
        <h1 className="type-title">This page didn&apos;t load</h1>
        <p className="mt-3 type-body">
          Check your connection, then try again. If it keeps happening, wait a
          few minutes.
        </p>
        <Button size="lg" className="mt-6" onClick={() => retry()}>
          Try again
        </Button>
      </main>
    </ScreenMood>
  );
}
