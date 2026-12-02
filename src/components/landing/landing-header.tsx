"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Wordmark } from "@/components/brand/wordmark";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * The landing page's sticky header: the wordmark and Sign in. Once the
 * hero's buttons scroll away, a small "Open Pawgaling" joins them, so the
 * main action is always one tap away.
 *
 * The small button always takes its space (it's only invisible), so
 * nothing in the header moves when it arrives. On phones there is no room
 * for both, so it takes Sign in's place in the same grid cell.
 *
 * @param watchId - The id of the hero element whose leaving shows the button.
 */
export function LandingHeader({ watchId }: { watchId: string }) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const target = document.getElementById(watchId);
    if (!target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry) return;
      // Only once it has gone off the top, not while it's still below.
      setShown(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [watchId]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b-2 bg-snow transition-colors duration-200",
        shown ? "border-line" : "border-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1180px] items-center gap-3 px-4 md:h-[76px] md:px-8">
        <Link
          href="/"
          className="rounded-lg outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid"
        >
          <Wordmark className="text-[28px] md:text-[34px]" />
          <span className="sr-only">, home</span>
        </Link>
        <div className="ml-auto grid items-center justify-items-end md:flex md:gap-3">
          <span
            // Hidden from keyboards and screen readers until it shows,
            // so the page has one "Open Pawgaling" in the hero until then.
            inert={!shown}
            aria-hidden={!shown || undefined}
            className={cn(
              "transition-[opacity,transform,visibility] duration-200 ease-out-strong [grid-area:1/1] reduce-motion:translate-y-0",
              shown
                ? "visible translate-y-0 opacity-100"
                : "invisible -translate-y-1 opacity-0",
            )}
          >
            <Link href="/home" className={buttonVariants({ size: "sm" })}>
              Open Pawgaling
            </Link>
          </span>
          <Link
            href="/sign-in"
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: cn(
                "[grid-area:1/1]",
                shown && "max-md:invisible max-md:opacity-0",
              ),
            })}
          >
            Sign in
          </Link>
        </div>
      </div>
    </header>
  );
}
