import { FileText, MapPin, Siren, X } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Wordmark } from "@/components/brand/wordmark";
import { ScreenMood } from "@/components/design/screen-mood";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const FOCUS =
  "outline-hidden focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ube";

/**
 * Emergency mode in the new look: a still white page with no pet, no
 * pets row and no dock. One siren, the pet's name in large type, why
 * (the urgent signs, read from the rules), the plain instruction that
 * works even if Maps won't open, then one action, "Go to a vet now",
 * and the vet summary under it. Nothing moves and nothing plays.
 *
 * It hides the app's own row and dock the way a flow does (the
 * `in-flow:` variant reads `data-flow-shell`).
 */
export function EmergencyScreen({
  name,
  reasons,
  bite,
  mapUrl,
  summary,
  disclaimer,
}: {
  name: string;
  /** The urgent signs' messages, and the AI's summary when there is one. */
  reasons: readonly string[];
  /** Someone was bitten: where they should go too. */
  bite?: ReactNode;
  /** A map of nearby vets. */
  mapUrl: string;
  summary: { href: string; label: string };
  /** The AI disclaimer, when an AI answer is among the reasons. */
  disclaimer?: ReactNode;
}) {
  return (
    <ScreenMood mood="emergency" className="flex flex-col">
      <div data-flow-shell className="flex flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-3 px-4 md:h-20 md:px-8 lg:px-10">
          <Link href="/home" className={cn("rounded-lg", FOCUS)}>
            <Wordmark className="text-[25px] md:text-[30px]" />
          </Link>
          <Link
            href="/home"
            aria-label="Home"
            className={cn(
              "flex size-11 items-center justify-center rounded-full bg-white text-ink ring-1 ring-ink/8",
              FOCUS,
            )}
          >
            <X aria-hidden className="size-[22px]" strokeWidth={2.4} />
          </Link>
        </header>

        <section
          aria-labelledby="emergency-title"
          className="mx-auto w-full max-w-[560px] px-6 pt-8 pb-10 lg:pt-24"
        >
          <span className="flex size-[72px] items-center justify-center rounded-full bg-gumamela text-white">
            <Siren aria-hidden className="size-9" strokeWidth={2} />
          </span>
          <h1
            id="emergency-title"
            className="mt-7 font-heading text-[42px] leading-[1.02] font-semibold tracking-[-0.015em] text-wrap text-ink lg:text-[64px]"
          >
            {name} needs a vet now
          </h1>
          {reasons.map((reason) => (
            <p
              key={reason}
              className="mt-4 font-heading text-[21px] leading-[1.35] font-semibold text-wrap text-ink lg:text-[24px]"
            >
              {reason}
            </p>
          ))}
          {/* The instruction stands on its own, so it works without Maps. */}
          <p className="mt-3 text-[16px] leading-[1.55] text-wrap text-ink">
            Go to the nearest vet clinic or animal hospital now. Don&apos;t wait
            to see if it gets better.
          </p>
          {bite && <div className="mt-7">{bite}</div>}

          <a
            href={mapUrl}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({
              variant: "emergency",
              className: "mt-8 h-16 w-full",
            })}
          >
            <MapPin aria-hidden className="size-6" />
            Go to a vet now
            <span className="sr-only"> (opens a map of nearby vets)</span>
          </a>
          <p
            aria-hidden
            className="mt-3 text-center text-[13.5px] font-bold text-paper-muted"
          >
            Opens a map of nearby vets
          </p>
          <Link
            href={summary.href}
            className={buttonVariants({
              size: "lg",
              variant: "outline",
              // A warm rim on the white page, not the brand's cool line.
              className:
                "mt-5 w-full border-paper-line text-ink [--edge:var(--color-paper-line)]",
            })}
          >
            <FileText aria-hidden />
            {summary.label}
          </Link>
          {disclaimer && <div className="mt-7">{disclaimer}</div>}
        </section>
      </div>
    </ScreenMood>
  );
}
