"use client";

import { ScreenMood } from "@/components/design/screen-mood";
import { Button } from "@/components/ui/button";

/**
 * Shown inside the app shell when a screen can't load, e.g. when the
 * database doesn't answer: the same calm message in a bordered card,
 * with no pet and no motion, since something went wrong. Next.js keeps
 * the details in the server logs; "Try again" fetches the screen again.
 */
export default function AppError({ retry }: { retry: () => void }) {
  return (
    <ScreenMood mood="results">
      <div className="mx-auto w-full max-w-xl px-4 pt-10 pb-32 md:pt-16">
        <div className="rounded-card border-2 border-line bg-snow p-6 md:p-8">
          <h1 className="type-title text-ink">This screen didn&apos;t load</h1>
          <p className="mt-2 type-body">
            Check your connection, then try again. If it keeps happening, wait a
            few minutes.
          </p>
          <Button
            size="lg"
            className="mt-6 w-full sm:w-auto"
            onClick={() => retry()}
          >
            Try again
          </Button>
        </div>
      </div>
    </ScreenMood>
  );
}
